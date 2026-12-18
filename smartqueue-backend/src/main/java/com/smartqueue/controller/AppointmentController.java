package com.smartqueue.controller;

import com.smartqueue.entity.*;
import com.smartqueue.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentRepository appointmentRepository;
    private final ServiceItemRepository serviceRepository;
    private final NotificationRepository notificationRepository;

    public AppointmentController(
            AppointmentRepository appointmentRepository,
            ServiceItemRepository serviceRepository,
            NotificationRepository notificationRepository) {
        this.appointmentRepository = appointmentRepository;
        this.serviceRepository = serviceRepository;
        this.notificationRepository = notificationRepository;
    }

    @GetMapping("/slots")
    public List<String> getSlots(
            @RequestParam Long serviceId,
            @RequestParam String date) {
        serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        return List.of("10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00");
    }

    @PostMapping
    @Transactional
    public Map<String, Object> createAppointment(@RequestBody Map<String, Object> body, @AuthenticationPrincipal User user) {
        user = resolveUser(user);
        if (body.get("serviceId") == null || body.get("slotDateTime") == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "serviceId and slotDateTime are required");
        }
        Long serviceId = Long.valueOf(body.get("serviceId").toString());
        LocalDateTime slot = LocalDateTime.parse(body.get("slotDateTime").toString());
        String notes = body.get("notes") != null ? body.get("notes").toString() : null;

        ServiceItem service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));

        Appointment appt = new Appointment();
        appt.setStudent(user);
        appt.setService(service);
        appt.setSlotDateTime(slot);
        appt.setNotes(notes);
        appt.setStatus(AppointmentStatus.PENDING);
        Appointment saved = appointmentRepository.save(appt);

        Notification n = new Notification();
        n.setUser(user);
        n.setMessage("Your appointment request for " + service.getName() + " is PENDING approval at " + slot + ".");
        notificationRepository.save(n);

        return apptMap(saved);
    }

    private User resolveUser(User principal) {
        if (principal != null) return principal;
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            return user;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
    }

    @GetMapping("/my")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> myAppointments(@AuthenticationPrincipal User user) {
        return appointmentRepository.findByStudentIdOrderBySlotDateTimeDesc(user.getId())
                .stream().map(this::apptMap).toList();
    }

    @PatchMapping("/{id}/cancel")
    @Transactional
    public Map<String, Object> cancelAppointment(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Appointment appt = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        if (!appt.getStudent().getId().equals(user.getId()) && user.getRole() == Role.STUDENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your appointment");
        }
        appt.setStatus(AppointmentStatus.CANCELLED);
        return apptMap(appointmentRepository.save(appt));
    }

    private Map<String, Object> apptMap(Appointment a) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", a.getId());
        map.put("ref", "APT-" + a.getId());
        map.put("serviceId", a.getService().getId());
        map.put("serviceName", a.getService().getName());
        map.put("department", a.getService().getDepartment().getName());
        map.put("studentId", a.getStudent().getId());
        map.put("studentName", a.getStudent().getName());
        map.put("slotDateTime", a.getSlotDateTime().toString());
        map.put("date", a.getSlotDateTime().toLocalDate().toString());
        map.put("time", String.format("%02d:%02d", a.getSlotDateTime().getHour(), a.getSlotDateTime().getMinute()));
        map.put("status", a.getStatus().name());
        map.put("notes", a.getNotes());
        return map;
    }
}
