package com.buscavoo.repository;

import com.buscavoo.model.SearchRequestLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SearchRequestLogRepository extends JpaRepository<SearchRequestLog, Long> {
}
