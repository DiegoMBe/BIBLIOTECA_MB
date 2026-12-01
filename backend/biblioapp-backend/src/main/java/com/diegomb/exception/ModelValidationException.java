package com.diegomb.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.BAD_REQUEST)
public class ModelValidationException extends RuntimeException {

    public ModelValidationException(String message) {
        super(message);
    }
}
