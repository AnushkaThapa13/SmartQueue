package com.smartqueue.config;

import com.smartqueue.entity.*;
import com.smartqueue.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedDatabase(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            ServiceItemRepository serviceRepository,
            ServiceHourRepository hourRepository,
            PasswordEncoder passwordEncoder) {
        return args -> {
            if (departmentRepository.count() == 0) {
                List<String[]> deptSpecs = List.of(
                        new String[]{"Fee Cell", "Fee payment issues, scholarship queries, and refunds"},
                        new String[]{"Exam Cell", "Exam forms, admit cards, result queries, and certificates"},
                        new String[]{"Stationery", "Books, forms, and campus stationery supplies"},
                        new String[]{"Canteen", "Campus food & refreshments queue management"},
                        new String[]{"Student Help Desk", "General student support and administrative queries"}
                );

                ServiceItem firstService = null;
                for (String[] spec : deptSpecs) {
                    Department dept = new Department();
                    dept.setName(spec[0]);
                    dept.setDescription(spec[1]);
                    dept.setActive(true);
                    Department savedDept = departmentRepository.save(dept);

                    ServiceItem svc = new ServiceItem();
                    svc.setDepartment(savedDept);
                    svc.setName(spec[0] + " Counter");
                    svc.setDescription(spec[1]);
                    svc.setTokenPrefix(spec[0].substring(0, 1).toUpperCase());
                    svc.setAvgServiceMinutes(5);
                    svc.setOpen(true);
                    ServiceItem savedSvc = serviceRepository.save(svc);
                    if (firstService == null) {
                        firstService = savedSvc;
                    }

                    for (DayOfWeek dow : List.of(
                            DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                            DayOfWeek.THURSDAY, DayOfWeek.FRIDAY)) {
                        ServiceHour sh = new ServiceHour();
                        sh.setService(savedSvc);
                        sh.setDayOfWeek(dow);
                        sh.setStartTime(LocalTime.of(9, 0));
                        sh.setEndTime(LocalTime.of(17, 0));
                        sh.setActive(true);
                        hourRepository.save(sh);
                    }
                }

            }

            if (userRepository.findByEmail("admin@smartqueue.edu").isEmpty()) {
                User admin = new User();
                admin.setName("Campus Admin");
                admin.setEmail("admin@smartqueue.edu");
                admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
                admin.setRole(Role.ADMIN);
                admin.setActive(true);
                userRepository.save(admin);
            }

            if (userRepository.findByEmail("staff@smartqueue.edu").isEmpty()) {
                User staff = new User();
                staff.setName("Fee Cell Staff");
                staff.setEmail("staff@smartqueue.edu");
                staff.setPasswordHash(passwordEncoder.encode("Staff@123"));
                staff.setRole(Role.STAFF);
                staff.setActive(true);
                List<ServiceItem> services = serviceRepository.findAll();
                if (!services.isEmpty()) {
                    staff.setAssignedServiceId(services.get(0).getId());
                }
                User savedStaff = userRepository.save(staff);
                if (!services.isEmpty()) {
                    ServiceItem firstService = services.get(0);
                    firstService.setAssignedStaffId(savedStaff.getId());
                    serviceRepository.save(firstService);
                }
            }

            if (userRepository.findByEmail("student@smartqueue.edu").isEmpty()) {
                User student = new User();
                student.setName("Demo Student");
                student.setEmail("student@smartqueue.edu");
                student.setRollNumber("STU-2026-001");
                student.setPasswordHash(passwordEncoder.encode("Student@123"));
                student.setRole(Role.STUDENT);
                student.setActive(true);
                userRepository.save(student);
            }
        };
    }
}
