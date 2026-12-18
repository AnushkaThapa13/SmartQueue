package com.smartqueue.repository;

import com.smartqueue.entity.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByStudentIdOrderBySlotDateTimeDesc(Long studentId);
    List<Appointment> findByServiceIdOrderBySlotDateTimeAsc(Long serviceId);
}
