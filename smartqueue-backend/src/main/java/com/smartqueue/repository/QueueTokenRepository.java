package com.smartqueue.repository;

import com.smartqueue.entity.QueueToken;
import com.smartqueue.entity.TokenStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface QueueTokenRepository extends JpaRepository<QueueToken, Long> {
    @Query("SELECT t FROM QueueToken t WHERE t.service.id = :serviceId AND t.status IN (com.smartqueue.entity.TokenStatus.APPROVED, com.smartqueue.entity.TokenStatus.WAITING) ORDER BY t.priority DESC, t.createdAt ASC")
    List<QueueToken> findWaitingOrdered(@Param("serviceId") Long serviceId);

    Optional<QueueToken> findFirstByServiceIdAndStatusInOrderByCalledAtDesc(Long serviceId, List<TokenStatus> statuses);

    List<QueueToken> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    List<QueueToken> findByServiceIdOrderByCreatedAtDesc(Long serviceId);

    long countByServiceId(Long serviceId);
}
