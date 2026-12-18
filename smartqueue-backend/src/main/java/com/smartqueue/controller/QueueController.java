package com.smartqueue.controller;

import com.smartqueue.entity.TokenStatus;
import com.smartqueue.entity.User;
import com.smartqueue.service.QueueService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import org.springframework.web.server.ResponseStatusException;
import com.smartqueue.repository.UserRepository;
import com.smartqueue.security.JwtService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@RestController
@RequestMapping("/api")
public class QueueController {

    private final QueueService queueService;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public QueueController(QueueService queueService, UserRepository userRepository, JwtService jwtService) {
        this.queueService = queueService;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
    }

    @PostMapping("/queues/{serviceId}/join")
    public Map<String, Object> joinQueue(
            @PathVariable Long serviceId,
            @RequestBody(required = false) Map<String, Object> body,
            Authentication authentication,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        User user = resolveBearerUser(authorization);
        Integer priority = (body != null && body.get("priority") != null)
                ? Integer.valueOf(body.get("priority").toString())
                : 1;
            return queueService.joinQueue(serviceId, user, priority);
    }

    @PostMapping("/tokens")
    public Map<String, Object> requestToken(
            @RequestBody Map<String, Object> body,
            Authentication authentication,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        User user = resolveBearerUser(authorization);
        if (body == null || body.get("serviceId") == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "serviceId is required");
        }
        Long serviceId = Long.valueOf(body.get("serviceId").toString());
        Integer priority = body.get("priority") != null
                ? Integer.valueOf(body.get("priority").toString())
                : 1;
        return queueService.joinQueue(serviceId, user, priority);
    }

    private User resolveBearerUser(String authorization) {
        if (authorization == null || !authorization.trim().startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        try {
            String token = authorization.trim().substring(7).trim();
            String email = jwtService.extractEmail(token);
            if (email == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
            }
            return userRepository.findByEmail(email)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid authentication token");
        }
    }

    private User resolveUser(User principal, Authentication authentication, String authorization) {
        if (principal != null) return principal;
        if (authorization != null && authorization.trim().startsWith("Bearer ")) {
            try {
                String email = jwtService.extractEmail(authorization.trim().substring(7).trim());
                if (email != null) {
                    User resolved = userRepository.findByEmail(email).orElse(null);
                    if (resolved != null) return resolved;
                }
            } catch (Exception ignored) {
            }
        }
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            return user;
        }
        if (authentication != null && authentication.getName() != null) {
            User resolved = userRepository.findByEmail(authentication.getName()).orElse(null);
            if (resolved != null) return resolved;
        }
        Authentication contextAuthentication = SecurityContextHolder.getContext().getAuthentication();
        if (contextAuthentication != null && contextAuthentication.getPrincipal() instanceof User user) {
            return user;
        }
        if (authorization != null && authorization.trim().startsWith("Bearer ")) {
            try {
                String email = jwtService.extractEmail(authorization.trim().substring(7).trim());
                if (email != null) {
                    User resolved = userRepository.findByEmail(email).orElse(null);
                    if (resolved != null) return resolved;
                }
            } catch (Exception ignored) {
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    @GetMapping("/queues/{serviceId}/snapshot")
    public Map<String, Object> getSnapshot(@PathVariable Long serviceId) {
        return queueService.getSnapshot(serviceId);
    }

    @GetMapping("/queue/{serviceId}")
    public Map<String, Object> getQueueSnapshot(@PathVariable Long serviceId) {
        return queueService.getSnapshot(serviceId);
    }

    @GetMapping("/tokens/my")
    public List<Map<String, Object>> myTokens(@AuthenticationPrincipal User user) {
        return queueService.getStudentTokens(user.getId());
    }

    @GetMapping("/queue/my-active")
    public List<Map<String, Object>> myActiveQueue(@AuthenticationPrincipal User user) {
        return user == null ? List.of() : queueService.getStudentActiveTokens(user.getId());
    }

    @GetMapping("/tokens/my-active")
    public ResponseEntity<Map<String, Object>> myActiveToken(@AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.noContent().build();
        }
        List<Map<String, Object>> active = queueService.getStudentActiveTokens(user.getId());
        return active.isEmpty()
                ? ResponseEntity.noContent().build()
                : ResponseEntity.ok(active.get(0));
    }

    @GetMapping("/queue/my-history")
    public List<Map<String, Object>> myHistoryQueue(@AuthenticationPrincipal User user) {
        return queueService.getStudentHistoryTokens(user.getId());
    }

    @GetMapping("/tokens/my-history")
    public List<Map<String, Object>> myTokenHistory(@AuthenticationPrincipal User user) {
        return queueService.getStudentHistoryTokens(user.getId());
    }

    @PostMapping("/staff/queues/{serviceId}/call-next")
    public Map<String, Object> callNext(@PathVariable Long serviceId, @AuthenticationPrincipal User user) {
        return queueService.callNext(serviceId, user);
    }

    @GetMapping("/tokens/staff/{serviceId}")
    public List<Map<String, Object>> staffTokens(
            @PathVariable Long serviceId,
            @AuthenticationPrincipal User user) {
        return queueService.getStaffServiceTokens(serviceId, user);
    }

    @PatchMapping("/staff/tokens/{tokenId}/approve")
    public Map<String, Object> approveToken(
            @PathVariable Long tokenId,
            @AuthenticationPrincipal User user) {
        return queueService.approveTokenRequest(tokenId, user);
    }

    @PatchMapping("/staff/tokens/{tokenId}/reject")
    public Map<String, Object> rejectToken(
            @PathVariable Long tokenId,
            @RequestBody(required = false) Map<String, Object> body,
            @AuthenticationPrincipal User user) {
        String reason = body != null && body.get("reason") != null ? body.get("reason").toString() : null;
        return queueService.rejectTokenRequest(tokenId, reason, user);
    }

    @PatchMapping("/staff/tokens/{tokenId}/call")
    public Map<String, Object> callToken(
            @PathVariable Long tokenId,
            @AuthenticationPrincipal User user) {
        return queueService.callTokenRequest(tokenId, user);
    }

    @PatchMapping("/queue/tokens/{tokenId}/cancel")
    public Map<String, Object> cancelToken(
            @PathVariable Long tokenId,
            @AuthenticationPrincipal User user) {
        return queueService.cancelStudentToken(tokenId, user);
    }

    @GetMapping("/queue/{serviceId}/history")
    public List<Map<String, Object>> serviceHistory(
            @PathVariable Long serviceId,
            @AuthenticationPrincipal User user) {
        return queueService.getServiceHistory(serviceId, user);
    }

    @PatchMapping("/staff/tokens/{tokenId}/status")
    public Map<String, Object> updateStatus(
            @PathVariable Long tokenId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User user) {
        TokenStatus status = TokenStatus.valueOf(body.get("status").toUpperCase());
        return queueService.updateTokenStatus(tokenId, status, user);
    }
}