package com.buscavoo.dto;

import java.time.LocalDate;

public class FlightMatrixRequest {
    private String originCode;
    private String destinationCode;
    private LocalDate baseDepartureDate;
    private LocalDate baseReturnDate;
    private int daysRange;

    public FlightMatrixRequest() {}

    public String getOriginCode() {
        return originCode;
    }

    public void setOriginCode(String originCode) {
        this.originCode = originCode;
    }

    public String getDestinationCode() {
        return destinationCode;
    }

    public void setDestinationCode(String destinationCode) {
        this.destinationCode = destinationCode;
    }

    public LocalDate getBaseDepartureDate() {
        return baseDepartureDate;
    }

    public void setBaseDepartureDate(LocalDate baseDepartureDate) {
        this.baseDepartureDate = baseDepartureDate;
    }

    public LocalDate getBaseReturnDate() {
        return baseReturnDate;
    }

    public void setBaseReturnDate(LocalDate baseReturnDate) {
        this.baseReturnDate = baseReturnDate;
    }

    public int getDaysRange() {
        return daysRange;
    }

    public void setDaysRange(int daysRange) {
        this.daysRange = daysRange;
    }
}
