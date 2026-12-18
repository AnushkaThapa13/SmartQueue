package com.smartqueue.service;

import com.smartqueue.entity.*;
import com.smartqueue.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class QueueService {

    private final QueueTokenRepository tokenRepository;
    private final ServiceItemRepository serviceRepository;
    private final QueueEventRepository eventRepository;
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public QueueService(
            QueueTokenRepository tokenRepository,
            ServiceItemRepository serviceRepository,
            QueueEventRepository eventRepository,
            NotificationRepository notificationRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.tokenRepository = tokenRepository;
        this.serviceRepository = serviceRepository;
        this.eventRepository = eventRepository;
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public Map<String, Object> joinQueue(Long serviceId, User student, Integer requestedPriority) {
        if (student.getRole() != Role.STUDENT && student.getRole() != Role.USER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students or users can join a queue");
        }
        List<TokenStatus> activeStatuses = List.of(TokenStatus.PENDING, TokenStatus.APPROVED, TokenStatus.SERVING,
                TokenStatus.WAITING, TokenStatus.CALLED, TokenStatus.IN_SERVICE);
        boolean alreadyActive = tokenRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .anyMatch(t -> activeStatuses.contains(t.getStatus()));
        if (alreadyActive) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You already have an active queue token");
        }
        int priority = (requestedPriority == null) ? 1 : requestedPriority;
        if (priority < 1 || priority > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Students may only request priority 1 (normal) or 2 (assisted)");
        }

        ServiceItem service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        if (!service.isOpen()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service queue is currently closed");
        }

        long seq = tokenRepository.countByServiceId(service.getId()) + 101;
        String tokenCode = service.getTokenPrefix() + "-" + seq;

        QueueToken token = new QueueToken();
        token.setTokenCode(tokenCode);
        token.setService(service);
        token.setStudent(student);
        token.setPriority(priority);
        token.setStatus(TokenStatus.PENDING);
        QueueToken saved = tokenRepository.save(token);

        recordEvent(saved, student, "JOIN_QUEUE", "Joined with priority " + priority);
        createNotification(student, "Your token request for " + service.getName() + " is PENDING approval. Token: " + tokenCode + ".");

        Map<String, Object> snapshot = buildSnapshot(service);
        broadcastSnapshot(service.getId(), snapshot);
        broadcastTokenUpdate(saved);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("token", tokenMap(saved));
        result.put("snapshot", snapshot);
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getSnapshot(Long serviceId) {
        ServiceItem service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        return buildSnapshot(service);
    }

    @Transactional
    public Map<String, Object> callNext(Long serviceId, User actor) {
        ServiceItem service = validateStaffAccess(serviceId, actor);

        List<TokenStatus> activeStatuses = List.of(TokenStatus.APPROVED, TokenStatus.SERVING, TokenStatus.CALLED, TokenStatus.IN_SERVICE);
        tokenRepository.findFirstByServiceIdAndStatusInOrderByCalledAtDesc(service.getId(), activeStatuses)
                .ifPresent(current -> {
                    current.setStatus(TokenStatus.COMPLETED);
                    current.setCompletedAt(Instant.now());
                    tokenRepository.save(current);
                    recordEvent(current, actor, "AUTO_COMPLETE_ON_NEXT", "Completed prior active token before calling next");
                });

        List<QueueToken> waiting = tokenRepository.findWaitingOrdered(service.getId());
        QueueToken next = null;
        if (!waiting.isEmpty()) {
            next = waiting.get(0);
            next.setStatus(TokenStatus.CALLED);
            next.setCalledAt(Instant.now());
            tokenRepository.save(next);
            recordEvent(next, actor, "CALL_NEXT", "Token called by staff");
            createNotification(next.getStudent(), "Your token " + next.getTokenCode() + " has been called at " + service.getName() + ".");
        }

        Map<String, Object> snapshot = buildSnapshot(service);
        broadcastSnapshot(service.getId(), snapshot);
        broadcastTokenUpdate(next);
        return Map.of("calledToken", next != null ? tokenMap(next) : null, "snapshot", snapshot);
    }

    @Transactional
    public Map<String, Object> updateTokenStatus(Long tokenId, TokenStatus targetStatus, User actor) {
        QueueToken token = tokenRepository.findById(tokenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        ServiceItem service = validateStaffAccess(token.getService().getId(), actor);

        token.setStatus(targetStatus);
        if (targetStatus == TokenStatus.CALLED || targetStatus == TokenStatus.IN_SERVICE || targetStatus == TokenStatus.SERVING) {
            if (token.getCalledAt() == null) {
                token.setCalledAt(Instant.now());
            }
        }
        if (targetStatus == TokenStatus.COMPLETED || targetStatus == TokenStatus.SKIPPED
                || targetStatus == TokenStatus.NO_SHOW || targetStatus == TokenStatus.CANCELLED) {
            token.setCompletedAt(Instant.now());
        }
        tokenRepository.save(token);

        recordEvent(token, actor, "STATUS_" + targetStatus.name(), "Status updated to " + targetStatus.name());
        createNotification(token.getStudent(), "Token " + token.getTokenCode() + " status is now " + targetStatus.name() + ".");

        Map<String, Object> snapshot = buildSnapshot(service);
        broadcastSnapshot(service.getId(), snapshot);
        broadcastTokenUpdate(token);
        return Map.of("token", tokenMap(token), "snapshot", snapshot);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStaffServiceTokens(Long serviceId, User actor) {
        ServiceItem service = validateStaffAccess(serviceId, actor);
        return tokenRepository.findByServiceIdOrderByCreatedAtDesc(service.getId()).stream()
                .map(this::tokenMap)
                .toList();
    }

    @Transactional
    public Map<String, Object> approveTokenRequest(Long tokenId, User actor) {
        QueueToken token = tokenRepository.findById(tokenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        validateStaffAccess(token.getService().getId(), actor);
        token.setStatus(TokenStatus.APPROVED);
        QueueToken saved = tokenRepository.save(token);
        recordEvent(saved, actor, "APPROVE_TOKEN", "Token approved");
        createNotification(saved.getStudent(), "Your token " + saved.getTokenCode() + " for " + saved.getService().getName() + " has been approved.");
        broadcastTokenUpdate(saved);
        broadcastSnapshot(saved.getService().getId(), buildSnapshot(saved.getService()));
        return Map.of("token", tokenMap(saved));
    }

    @Transactional
    public Map<String, Object> rejectTokenRequest(Long tokenId, String reason, User actor) {
        QueueToken token = tokenRepository.findById(tokenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        validateStaffAccess(token.getService().getId(), actor);
        token.setStatus(TokenStatus.REJECTED);
        token.setCompletedAt(Instant.now());
        QueueToken saved = tokenRepository.save(token);
        recordEvent(saved, actor, "REJECT_TOKEN", reason == null || reason.isBlank() ? "Token rejected" : reason);
        String message = "Your token " + saved.getTokenCode() + " for " + saved.getService().getName() + " was rejected.";
        if (reason != null && !reason.isBlank()) message += " Reason: " + reason;
        createNotification(saved.getStudent(), message);
        broadcastTokenUpdate(saved);
        broadcastSnapshot(saved.getService().getId(), buildSnapshot(saved.getService()));
        return Map.of("token", tokenMap(saved));
    }

    @Transactional
    public Map<String, Object> callTokenRequest(Long tokenId, User actor) {
        QueueToken token = tokenRepository.findById(tokenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        validateStaffAccess(token.getService().getId(), actor);
        token.setStatus(TokenStatus.CALLED);
        token.setCalledAt(Instant.now());
        QueueToken saved = tokenRepository.save(token);
        recordEvent(saved, actor, "CALL_TOKEN", "Token called");
        createNotification(saved.getStudent(), "Your token " + saved.getTokenCode() + " has been called.");
        broadcastTokenUpdate(saved);
        broadcastSnapshot(saved.getService().getId(), buildSnapshot(saved.getService()));
        return Map.of("token", tokenMap(saved));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStudentTokens(Long studentId) {
        return tokenRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::tokenMap)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStudentActiveTokens(Long studentId) {
        List<TokenStatus> activeStatuses = List.of(
                TokenStatus.PENDING,
                TokenStatus.APPROVED,
                TokenStatus.SERVING,
                TokenStatus.WAITING,
                TokenStatus.CALLED,
                TokenStatus.IN_SERVICE
        );
        return tokenRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .filter(t -> activeStatuses.contains(t.getStatus()))
                .map(this::tokenMap)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getStudentHistoryTokens(Long studentId) {
        List<TokenStatus> activeStatuses = List.of(
                TokenStatus.PENDING,
                TokenStatus.APPROVED,
                TokenStatus.SERVING,
                TokenStatus.WAITING,
                TokenStatus.CALLED,
                TokenStatus.IN_SERVICE
        );
        return tokenRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .filter(t -> !activeStatuses.contains(t.getStatus()))
                .map(this::tokenMap)
                .toList();
    }

    @Transactional
    public Map<String, Object> cancelStudentToken(Long tokenId, User student) {
        QueueToken token = tokenRepository.findById(tokenId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        if (!token.getStudent().getId().equals(student.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your token");
        }
        if (List.of(TokenStatus.COMPLETED, TokenStatus.SKIPPED, TokenStatus.NO_SHOW, TokenStatus.CANCELLED)
                .contains(token.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Token is already closed");
        }
        token.setStatus(TokenStatus.CANCELLED);
        token.setCompletedAt(Instant.now());
        tokenRepository.save(token);
        recordEvent(token, student, "STATUS_CANCELLED", "Student cancelled token");
        createNotification(student, "Token " + token.getTokenCode() + " was cancelled.");
        Map<String, Object> snapshot = buildSnapshot(token.getService());
        broadcastSnapshot(token.getService().getId(), snapshot);
        return Map.of("token", tokenMap(token), "snapshot", snapshot);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getServiceHistory(Long serviceId, User actor) {
        validateStaffAccess(serviceId, actor);
        List<TokenStatus> activeStatuses = List.of(
                TokenStatus.PENDING,
                TokenStatus.APPROVED,
                TokenStatus.SERVING,
                TokenStatus.WAITING,
                TokenStatus.CALLED,
                TokenStatus.IN_SERVICE
        );
        return tokenRepository.findByServiceIdOrderByCreatedAtDesc(serviceId).stream()
                .filter(t -> !activeStatuses.contains(t.getStatus()))
                .map(this::tokenMap)
                .toList();
    }

    private ServiceItem validateStaffAccess(Long serviceId, User actor) {
        ServiceItem service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        if (actor.getRole() == Role.STAFF) {
            if (actor.getAssignedServiceId() == null || !actor.getAssignedServiceId().equals(service.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Staff is not assigned to this service queue");
            }
        } else if (actor.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Insufficient permissions");
        }
        return service;
    }

    private Map<String, Object> buildSnapshot(ServiceItem service) {
        List<TokenStatus> activeStatuses = List.of(TokenStatus.SERVING, TokenStatus.CALLED, TokenStatus.IN_SERVICE);
        QueueToken currentToken = tokenRepository
                .findFirstByServiceIdAndStatusInOrderByCalledAtDesc(service.getId(), activeStatuses)
                .orElse(null);

        List<QueueToken> waiting = tokenRepository.findWaitingOrdered(service.getId());
        int avgMins = Math.max(1, service.getAvgServiceMinutes());

        List<Map<String, Object>> waitingList = new ArrayList<>();
        for (int i = 0; i < waiting.size(); i++) {
            QueueToken qt = waiting.get(i);
            int peopleAhead = i;
            Map<String, Object> item = tokenMap(qt);
            item.put("peopleAhead", peopleAhead);
            item.put("estimatedWaitMinutes", peopleAhead * avgMins);
            waitingList.add(item);
        }

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("serviceId", service.getId());
        snapshot.put("serviceName", service.getName());
        snapshot.put("avgServiceMinutes", avgMins);
        snapshot.put("isOpen", service.isOpen());
        snapshot.put("currentToken", currentToken != null ? tokenMap(currentToken) : null);
        snapshot.put("waitingCount", waiting.size());
        snapshot.put("waitingList", waitingList);
        snapshot.put("updatedAt", Instant.now().toString());
        return snapshot;
    }

    private void broadcastSnapshot(Long serviceId, Map<String, Object> snapshot) {
        messagingTemplate.convertAndSend("/topic/queue/" + serviceId, snapshot);
        messagingTemplate.convertAndSend("/topic/services/" + serviceId, snapshot);
    }

    private void broadcastTokenUpdate(QueueToken token) {
        messagingTemplate.convertAndSend("/topic/tokens", tokenMap(token));
        messagingTemplate.convertAndSend("/topic/tokens/" + token.getStudent().getId(), tokenMap(token));
        messagingTemplate.convertAndSend("/topic/services/" + token.getService().getId(), tokenMap(token));
    }

    private void recordEvent(QueueToken token, User actor, String actionType, String notes) {
        QueueEvent ev = new QueueEvent();
        ev.setToken(token);
        ev.setActor(actor);
        ev.setActionType(actionType);
        ev.setNotes(notes);
        eventRepository.save(ev);
    }

    private void createNotification(User user, String message) {
        Notification n = new Notification();
        n.setUser(user);
        n.setMessage(message);
        n.setReadFlag(false);
        notificationRepository.save(n);
    }

    public Map<String, Object> tokenMap(QueueToken t) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", t.getId());
        map.put("tokenCode", t.getTokenCode());
        map.put("token", t.getTokenCode());
        map.put("serviceId", t.getService().getId());
        map.put("serviceName", t.getService().getName());
        map.put("studentId", t.getStudent().getId());
        map.put("studentName", t.getStudent().getName());
        map.put("priority", t.getPriority());
        map.put("status", t.getStatus().name());
        map.put("createdAt", t.getCreatedAt().toString());
        map.put("joinedAt", t.getCreatedAt().toString());
        map.put("calledAt", t.getCalledAt() != null ? t.getCalledAt().toString() : null);
        map.put("completedAt", t.getCompletedAt() != null ? t.getCompletedAt().toString() : null);
        return map;
    }
}
