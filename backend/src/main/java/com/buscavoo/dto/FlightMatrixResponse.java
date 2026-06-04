package com.buscavoo.dto;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.List;

public class FlightMatrixResponse implements Serializable {
    private static final long serialVersionUID = 1L;

    private List<LocalDate> columnsDepartureDates;
    private List<LocalDate> rowsReturnDates;
    private List<MatrixCell> gridData;
    private AbsoluteBest absoluteBest;

    public FlightMatrixResponse() {}

    public FlightMatrixResponse(List<LocalDate> columnsDepartureDates, List<LocalDate> rowsReturnDates, List<MatrixCell> gridData, AbsoluteBest absoluteBest) {
        this.columnsDepartureDates = columnsDepartureDates;
        this.rowsReturnDates = rowsReturnDates;
        this.gridData = gridData;
        this.absoluteBest = absoluteBest;
    }

    public List<LocalDate> getColumnsDepartureDates() {
        return columnsDepartureDates;
    }

    public void setColumnsDepartureDates(List<LocalDate> columnsDepartureDates) {
        this.columnsDepartureDates = columnsDepartureDates;
    }

    public List<LocalDate> getRowsReturnDates() {
        return rowsReturnDates;
    }

    public void setRowsReturnDates(List<LocalDate> rowsReturnDates) {
        this.rowsReturnDates = rowsReturnDates;
    }

    public List<MatrixCell> getGridData() {
        return gridData;
    }

    public void setGridData(List<MatrixCell> gridData) {
        this.gridData = gridData;
    }

    public AbsoluteBest getAbsoluteBest() {
        return absoluteBest;
    }

    public void setAbsoluteBest(AbsoluteBest absoluteBest) {
        this.absoluteBest = absoluteBest;
    }
}
