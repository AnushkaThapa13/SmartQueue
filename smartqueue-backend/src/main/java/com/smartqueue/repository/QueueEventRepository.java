package com.smartqueue.repository;

import com.smartqueue.entity.QueueEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QueueEventRepository extends JpaRepository<QueueEvent, Long> {
    List<QueueEvent> findTop50ByOrderByCreatedAtDesc();
}
