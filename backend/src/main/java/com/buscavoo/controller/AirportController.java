package com.buscavoo.controller;

import com.buscavoo.model.Airport;
import com.buscavoo.repository.AirportRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/airports")
@CrossOrigin(origins = "*")
public class AirportController {

    private final AirportRepository airportRepository;

    public AirportController(AirportRepository airportRepository) {
        this.airportRepository = airportRepository;
    }

    @GetMapping
    public List<Airport> searchAirports(@RequestParam("query") String query) {
        if (query == null || query.trim().length() < 2) {
            return List.of();
        }
        return airportRepository.searchAirports(query.trim());
    }
}
