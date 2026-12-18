package com.smartqueue.controller;

import com.smartqueue.entity.Notification;
import com.smartqueue.entity.User;
import com.smartqueue.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    public List<Map<String, Object>> list(@AuthenticationPrincipal User user) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(n -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("id", n.getId());
                    map.put("message", n.getMessage());
                    map.put("readFlag", n.isReadFlag());
                    map.put("read", n.isReadFlag());
                    map.put("type", "INFO");
                    map.put("createdAt", n.getCreatedAt().toString());
                    return map;
                }).toList();
    }

    @PatchMapping("/{id}/read")
    public Map<String, Object> markRead(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!n.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your notification");
        }
        n.setReadFlag(true);
        Notification saved = notificationRepository.save(n);
        return Map.of("id", saved.getId(), "readFlag", saved.isReadFlag());
    }

    @PatchMapping("/read-all")
    public Map<String, Object> markAllRead(@AuthenticationPrincipal User user) {
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        for (Notification notification : notifications) {
            notification.setReadFlag(true);
        }
        notificationRepository.saveAll(notifications);
        return Map.of("updated", notifications.size());
    }
}
