package com.buscavoo.controller;

import com.buscavoo.dto.FlightMatrixRequest;
import com.buscavoo.dto.FlightMatrixResponse;
import com.buscavoo.service.FlightService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/flights")
@CrossOrigin(origins = "*")
public class FlightController {

    private final FlightService flightService;

    public FlightController(FlightService flightService) {
        this.flightService = flightService;
    }

    @PostMapping("/matrix")
    public ResponseEntity<FlightMatrixResponse> getMatrix(@RequestBody FlightMatrixRequest request) {
        if (request.getOriginCode() == null || request.getDestinationCode() == null ||
            request.getBaseDepartureDate() == null || request.getBaseReturnDate() == null) {
            return ResponseEntity.badRequest().build();
        }

        if (request.getBaseReturnDate().isBefore(request.getBaseDepartureDate())) {
            return ResponseEntity.badRequest().build();
        }

        FlightMatrixResponse response = flightService.getFlightMatrix(request);
        return ResponseEntity.ok(response);
    }
}
