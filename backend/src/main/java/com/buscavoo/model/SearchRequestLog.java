package com.buscavoo.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "search_request_log")
public class SearchRequestLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "origin_code", length = 3, nullable = false)
    private String originCode;

    @Column(name = "destination_code", length = 3, nullable = false)
    private String destinationCode;

    @Column(name = "base_departure_date", nullable = false)
    private LocalDate baseDepartureDate;

    @Column(name = "base_return_date", nullable = false)
    private LocalDate baseReturnDate;

    @Column(name = "search_timestamp", nullable = false)
    private LocalDateTime searchTimestamp;

    @Column(name = "execution_time_ms", nullable = false)
    private Long executionTimeMs;

    public SearchRequestLog() {}

    public SearchRequestLog(String originCode, String destinationCode, LocalDate baseDepartureDate, LocalDate baseReturnDate, LocalDateTime searchTimestamp, Long executionTimeMs) {
        this.originCode = originCode;
        this.destinationCode = destinationCode;
        this.baseDepartureDate = baseDepartureDate;
        this.baseReturnDate = baseReturnDate;
        this.searchTimestamp = searchTimestamp;
        this.executionTimeMs = executionTimeMs;
    }

    public Long getId() {
        return id;
    }

    public String getOriginCode() {
        return originCode;
    }

    public String getDestinationCode() {
        return destinationCode;
    }

    public LocalDate getBaseDepartureDate() {
        return baseDepartureDate;
    }

    public LocalDate getBaseReturnDate() {
        return baseReturnDate;
    }

    public LocalDateTime getSearchTimestamp() {
        return searchTimestamp;
    }

    public Long getExecutionTimeMs() {
        return executionTimeMs;
    }
}
