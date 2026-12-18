package com.smartqueue.controller;

import com.smartqueue.entity.*;
import com.smartqueue.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final DepartmentRepository departmentRepository;
    private final ServiceItemRepository serviceRepository;
    private final ServiceHourRepository hourRepository;
    private final UserRepository userRepository;
    private final QueueEventRepository eventRepository;
    private final AppointmentRepository appointmentRepository;
    private final QueueTokenRepository tokenRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminController(
            DepartmentRepository departmentRepository,
            ServiceItemRepository serviceRepository,
            ServiceHourRepository hourRepository,
            UserRepository userRepository,
            QueueEventRepository eventRepository,
            AppointmentRepository appointmentRepository,
            QueueTokenRepository tokenRepository,
            NotificationRepository notificationRepository,
            PasswordEncoder passwordEncoder) {
        this.departmentRepository = departmentRepository;
        this.serviceRepository = serviceRepository;
        this.hourRepository = hourRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.appointmentRepository = appointmentRepository;
        this.tokenRepository = tokenRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/departments")
    public Department createDepartment(@RequestBody Map<String, Object> body) {
        Department d = new Department();
        d.setName(body.get("name").toString());
        d.setDescription(body.get("description") != null ? body.get("description").toString() : null);
        d.setActive(body.get("active") == null || Boolean.parseBoolean(body.get("active").toString()));
        return departmentRepository.save(d);
    }

    @PostMapping("/services")
    public Map<String, Object> createService(@RequestBody Map<String, Object> body) {
        Long deptId = Long.valueOf(body.get("departmentId").toString());
        Department dept = departmentRepository.findById(deptId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));

        ServiceItem s = new ServiceItem();
        s.setDepartment(dept);
        s.setName(body.get("name").toString());
        s.setDescription(body.get("description") != null ? body.get("description").toString() : null);
        s.setTokenPrefix(body.get("tokenPrefix") != null ? body.get("tokenPrefix").toString() : "Q");
        s.setAvgServiceMinutes(body.get("avgServiceMinutes") != null ? Integer.parseInt(body.get("avgServiceMinutes").toString()) : 5);
        s.setOpen(body.get("isOpen") == null || Boolean.parseBoolean(body.get("isOpen").toString()));
        if (body.get("assignedStaffId") != null && !body.get("assignedStaffId").toString().isBlank()) {
            s.setAssignedStaffId(Long.valueOf(body.get("assignedStaffId").toString()));
        }
        ServiceItem saved = serviceRepository.save(s);
        return Map.of("id", saved.getId(), "name", saved.getName(), "departmentId", dept.getId());
    }

    @PatchMapping("/services/{id}")
    public Map<String, Object> updateService(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        ServiceItem s = serviceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        if (body.get("name") != null) s.setName(body.get("name").toString());
        if (body.get("description") != null) s.setDescription(body.get("description").toString());
        if (body.get("tokenPrefix") != null) s.setTokenPrefix(body.get("tokenPrefix").toString());
        if (body.get("avgServiceMinutes") != null) s.setAvgServiceMinutes(Integer.parseInt(body.get("avgServiceMinutes").toString()));
        if (body.get("isOpen") != null) s.setOpen(Boolean.parseBoolean(body.get("isOpen").toString()));
        if (body.containsKey("assignedStaffId")) {
            Long staffId = (body.get("assignedStaffId") == null || body.get("assignedStaffId").toString().isBlank())
                    ? null : Long.valueOf(body.get("assignedStaffId").toString());
            s.setAssignedStaffId(staffId);
            if (staffId != null) {
                userRepository.findById(staffId).ifPresent(staffUser -> {
                    staffUser.setAssignedServiceId(s.getId());
                    userRepository.save(staffUser);
                });
            }
        }
        ServiceItem saved = serviceRepository.save(s);
        return Map.of("id", saved.getId(), "name", saved.getName(), "isOpen", saved.isOpen(), "avgServiceMinutes", saved.getAvgServiceMinutes());
    }

    @PutMapping("/services/{id}/hours")
    @Transactional
    @SuppressWarnings("unchecked")
    public List<ServiceHour> replaceHours(@PathVariable Long id, @RequestBody List<Map<String, Object>> hoursPayload) {
        ServiceItem s = serviceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        hourRepository.deleteByServiceId(id);
        List<ServiceHour> created = new ArrayList<>();
        for (Map<String, Object> h : hoursPayload) {
            ServiceHour sh = new ServiceHour();
            sh.setService(s);
            sh.setDayOfWeek(DayOfWeek.valueOf(h.get("dayOfWeek").toString().toUpperCase()));
            sh.setStartTime(LocalTime.parse(h.get("startTime").toString()));
            sh.setEndTime(LocalTime.parse(h.get("endTime").toString()));
            sh.setActive(h.get("active") == null || Boolean.parseBoolean(h.get("active").toString()));
            created.add(hourRepository.save(sh));
        }
        return created;
    }

    @GetMapping("/users")
    public List<Map<String, Object>> listUsers() {
        return userRepository.findAll().stream().map(u -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", u.getId());
            m.put("name", u.getName());
            m.put("email", u.getEmail());
            m.put("rollNumber", u.getRollNumber());
            m.put("role", u.getRole().name());
            m.put("active", u.isActive());
            m.put("assignedServiceId", u.getAssignedServiceId());
            return m;
        }).toList();
    }

    @PostMapping("/users")
    public Map<String, Object> createUser(@RequestBody Map<String, Object> body) {
        String email = body.get("email").toString();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        }
        User u = new User();
        u.setName(body.get("name").toString());
        u.setEmail(email);
        u.setRollNumber(body.get("rollNumber") != null ? body.get("rollNumber").toString() : null);
        u.setPasswordHash(passwordEncoder.encode(body.get("password").toString()));
        u.setRole(Role.valueOf(body.get("role").toString().toUpperCase()));
        u.setActive(body.get("active") == null || Boolean.parseBoolean(body.get("active").toString()));
        if (body.get("assignedServiceId") != null && !body.get("assignedServiceId").toString().isBlank()) {
            u.setAssignedServiceId(Long.valueOf(body.get("assignedServiceId").toString()));
        }
        User saved = userRepository.save(u);
        return Map.of("id", saved.getId(), "email", saved.getEmail(), "role", saved.getRole().name());
    }

    @PatchMapping("/users/{id}")
    public Map<String, Object> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (body.get("active") != null) u.setActive(Boolean.parseBoolean(body.get("active").toString()));
        if (body.get("role") != null) u.setRole(Role.valueOf(body.get("role").toString().toUpperCase()));
        if (body.containsKey("assignedServiceId")) {
            u.setAssignedServiceId((body.get("assignedServiceId") == null || body.get("assignedServiceId").toString().isBlank())
                    ? null : Long.valueOf(body.get("assignedServiceId").toString()));
        }
        User saved = userRepository.save(u);
        return Map.of("id", saved.getId(), "role", saved.getRole().name(), "active", saved.isActive(), "assignedServiceId", saved.getAssignedServiceId());
    }

    @GetMapping("/appointments/pending")
    public List<Map<String, Object>> pendingAppointments() {
        return appointmentRepository.findAll().stream()
                .filter(a -> a.getStatus() == AppointmentStatus.PENDING)
                .sorted(Comparator.comparing(Appointment::getSlotDateTime))
                .map(this::appointmentMap)
                .toList();
    }

    @PatchMapping("/appointments/{id}/approve")
    @Transactional
    public Map<String, Object> approveAppointment(@PathVariable Long id) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        appointment.setStatus(AppointmentStatus.APPROVED);
        Appointment saved = appointmentRepository.save(appointment);
        createNotification(saved.getStudent(), "Your appointment for " + saved.getService().getName()
                + " on " + saved.getSlotDateTime() + " has been approved!");
        return appointmentMap(saved);
    }

    @PatchMapping("/appointments/{id}/reject")
    @Transactional
    public Map<String, Object> rejectAppointment(@PathVariable Long id) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        appointment.setStatus(AppointmentStatus.REJECTED);
        Appointment saved = appointmentRepository.save(appointment);
        createNotification(saved.getStudent(), "Your appointment request for " + saved.getService().getName()
                + " on " + saved.getSlotDateTime() + " was rejected.");
        return appointmentMap(saved);
    }

    @GetMapping("/tokens/pending")
    public List<Map<String, Object>> pendingTokens() {
        return tokenRepository.findAll().stream()
                .filter(t -> t.getStatus() == TokenStatus.PENDING)
                .sorted(Comparator.comparing(QueueToken::getCreatedAt))
                .map(this::tokenMap)
                .toList();
    }

    @PatchMapping("/tokens/{id}/approve")
    @Transactional
    public Map<String, Object> approveToken(@PathVariable Long id) {
        QueueToken token = tokenRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        if (token.getTokenCode() == null || token.getTokenCode().isBlank()) {
            long seq = tokenRepository.countByServiceId(token.getService().getId()) + 100;
            token.setTokenCode(token.getService().getTokenPrefix() + "-" + seq);
        }
        token.setStatus(TokenStatus.APPROVED);
        QueueToken saved = tokenRepository.save(token);
        createNotification(saved.getStudent(), "Your appointment/token for " + saved.getService().getName()
                + " has been approved! Token: " + saved.getTokenCode());
        return tokenMap(saved);
    }

    @PatchMapping("/tokens/{id}/reject")
    @Transactional
    public Map<String, Object> rejectToken(@PathVariable Long id) {
        QueueToken token = tokenRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Token not found"));
        token.setStatus(TokenStatus.REJECTED);
        QueueToken saved = tokenRepository.save(token);
        createNotification(saved.getStudent(), "Your token request for " + saved.getService().getName()
                + " was rejected.");
        return tokenMap(saved);
    }

    private void createNotification(User user, String message) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setMessage(message);
        notification.setReadFlag(false);
        notificationRepository.save(notification);
    }

    private Map<String, Object> appointmentMap(Appointment appointment) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", appointment.getId());
        map.put("studentId", appointment.getStudent().getId());
        map.put("studentName", appointment.getStudent().getName());
        map.put("serviceId", appointment.getService().getId());
        map.put("serviceName", appointment.getService().getName());
        map.put("slotDateTime", appointment.getSlotDateTime().toString());
        map.put("status", appointment.getStatus().name());
        map.put("notes", appointment.getNotes());
        return map;
    }

    private Map<String, Object> tokenMap(QueueToken token) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", token.getId());
        map.put("tokenCode", token.getTokenCode());
        map.put("token", token.getTokenCode());
        map.put("studentId", token.getStudent().getId());
        map.put("studentName", token.getStudent().getName());
        map.put("serviceId", token.getService().getId());
        map.put("serviceName", token.getService().getName());
        map.put("status", token.getStatus().name());
        map.put("createdAt", token.getCreatedAt().toString());
        return map;
    }

    @GetMapping("/events")
    public List<Map<String, Object>> recentEvents() {
        return eventRepository.findTop50ByOrderByCreatedAtDesc().stream().map(e -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", e.getId());
            m.put("actionType", e.getActionType());
            m.put("notes", e.getNotes());
            m.put("createdAt", e.getCreatedAt().toString());
            m.put("tokenCode", e.getToken() != null ? e.getToken().getTokenCode() : null);
            m.put("actorEmail", e.getActor() != null ? e.getActor().getEmail() : null);
            return m;
        }).toList();
    }
}
