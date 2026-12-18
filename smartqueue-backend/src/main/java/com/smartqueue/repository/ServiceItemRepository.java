package com.smartqueue.repository;

import com.smartqueue.entity.ServiceItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ServiceItemRepository extends JpaRepository<ServiceItem, Long> {
    List<ServiceItem> findByDepartmentId(Long departmentId);
    List<ServiceItem> findByAssignedStaffId(Long staffId);
}
