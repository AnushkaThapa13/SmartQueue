package com.smartqueue.controller;

import com.smartqueue.entity.Department;
import com.smartqueue.entity.ServiceItem;
import com.smartqueue.repository.DepartmentRepository;
import com.smartqueue.repository.ServiceHourRepository;
import com.smartqueue.repository.ServiceItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@RestController
@RequestMapping("/api")
public class ServiceController {

    private final DepartmentRepository departmentRepository;
    private final ServiceItemRepository serviceRepository;
    private final ServiceHourRepository hourRepository;

    public ServiceController(
            DepartmentRepository departmentRepository,
            ServiceItemRepository serviceRepository,
            ServiceHourRepository hourRepository) {
        this.departmentRepository = departmentRepository;
        this.serviceRepository = serviceRepository;
        this.hourRepository = hourRepository;
    }

    @GetMapping("/departments")
    public List<Department> getDepartments() {
        return departmentRepository.findAll();
    }

    @GetMapping("/services")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getServices(@RequestParam(required = false) Long departmentId) {
        List<ServiceItem> items = (departmentId != null)
                ? serviceRepository.findByDepartmentId(departmentId)
                : serviceRepository.findAll();
        return items.stream().<Map<String, Object>>map(this::serviceMap).toList();
    }

    @GetMapping("/services/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> getService(@PathVariable Long id) {
        ServiceItem s = serviceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service not found"));
        Map<String, Object> map = serviceMap(s);
        map.put("hours", hourRepository.findByServiceId(id));
        return map;
    }

    private Map<String, Object> serviceMap(ServiceItem s) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", s.getId());
        map.put("name", s.getName());
        map.put("description", s.getDescription());
        map.put("tokenPrefix", s.getTokenPrefix());
        map.put("avgServiceMinutes", s.getAvgServiceMinutes());
        map.put("isOpen", s.isOpen());
        map.put("assignedStaffId", s.getAssignedStaffId());
        map.put("departmentId", s.getDepartment().getId());
        map.put("departmentName", s.getDepartment().getName());
        return map;
    }
}
