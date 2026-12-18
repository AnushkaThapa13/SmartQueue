package com.smartqueue.repository;

import com.smartqueue.entity.ServiceHour;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ServiceHourRepository extends JpaRepository<ServiceHour, Long> {
    List<ServiceHour> findByServiceId(Long serviceId);
    void deleteByServiceId(Long serviceId);
}
