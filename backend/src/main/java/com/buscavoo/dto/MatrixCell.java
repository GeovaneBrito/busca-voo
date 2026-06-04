package com.buscavoo.dto;

import java.io.Serializable;
import java.time.LocalDate;

public class MatrixCell implements Serializable {
    private static final long serialVersionUID = 1L;

    private LocalDate departureDate;
    private LocalDate returnDate;
    private double price;
    private String currency;
    private String outboundAirline;
    private String inboundAirline;

    public MatrixCell() {}

    public MatrixCell(LocalDate departureDate, LocalDate returnDate, double price, String currency, String outboundAirline, String inboundAirline) {
        this.departureDate = departureDate;
        this.returnDate = returnDate;
        this.price = price;
        this.currency = currency;
        this.outboundAirline = outboundAirline;
        this.inboundAirline = inboundAirline;
    }

    public LocalDate getDepartureDate() {
        return departureDate;
    }

    public void setDepartureDate(LocalDate departureDate) {
        this.departureDate = departureDate;
    }

    public LocalDate getReturnDate() {
        return returnDate;
    }

    public void setReturnDate(LocalDate returnDate) {
        this.returnDate = returnDate;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getOutboundAirline() {
        return outboundAirline;
    }

    public void setOutboundAirline(String outboundAirline) {
        this.outboundAirline = outboundAirline;
    }

    public String getInboundAirline() {
        return inboundAirline;
    }

    public void setInboundAirline(String inboundAirline) {
        this.inboundAirline = inboundAirline;
    }
}
