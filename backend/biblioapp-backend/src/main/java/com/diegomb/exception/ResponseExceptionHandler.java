package com.diegomb.exception;

import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice // Se utiliza después de spring 1.5 > (Antes: @ControllerAdvise y @ResponseBody)
public class ResponseExceptionHandler { //extends ResponseEntityExceptionHandler {

    @ExceptionHandler(Exception.class)
    public ResponseEntity<CustomErrorTemplate> handleDefaultExceptions(Exception ex, WebRequest request){
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), ex.getMessage(), request.getDescription(false));

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(error);
    }

    @ExceptionHandler(ModelNotFoundException.class)
    public ResponseEntity<CustomErrorTemplate> handleModelNotFoundException(ModelNotFoundException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), ex.getMessage(), request.getDescription(false));
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
    }

    @ExceptionHandler({ArithmeticException.class, NumberFormatException.class})
    public ResponseEntity<CustomErrorTemplate> handleArithmeticException(RuntimeException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), ex.getMessage(), request.getDescription(false));
        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
    }

    @ExceptionHandler(ModelConflictException.class)
    public ResponseEntity<CustomErrorTemplate> handleModelConflictException(ModelConflictException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), ex.getMessage(), request.getDescription(false));
        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
    }

    @ExceptionHandler(ModelValidationException.class)
    public ResponseEntity<CustomErrorTemplate> handleModelValidationException(ModelValidationException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), ex.getMessage(), request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<CustomErrorTemplate> handleDataIntegrityViolationException(DataIntegrityViolationException ex, WebRequest request) {
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage(), ex); // La causa real (SQL) solo va al log, no al cliente
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), "DATA INTEGRITY VIOLATION", request.getDescription(false));
        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<CustomErrorTemplate> handleHttpMessageNotReadableException(HttpMessageNotReadableException ex, WebRequest request) {
        log.warn("Malformed JSON request: {}", ex.getMessage()); // Sin traza: es un error del cliente
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), "MALFORMED JSON REQUEST", request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<CustomErrorTemplate> handleMethodArgumentTypeMismatchException(MethodArgumentTypeMismatchException ex, WebRequest request) {
        String msg = "INVALID VALUE FOR " + ex.getName() + ": " + ex.getValue();
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), msg, request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    // Parámetro obligatorio ausente o vacío (?date1=): sin este handler caería en el genérico (500)
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<CustomErrorTemplate> handleMissingServletRequestParameterException(MissingServletRequestParameterException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), "MISSING PARAMETER: " + ex.getParameterName(), request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<CustomErrorTemplate> handleNoResourceFoundException(NoResourceFoundException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), "RESOURCE NOT FOUND", request.getDescription(false));
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<CustomErrorTemplate> handleHttpRequestMethodNotSupportedException(HttpRequestMethodNotSupportedException ex, WebRequest request) {
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), "METHOD NOT ALLOWED: " + ex.getMethod(), request.getDescription(false));
        ResponseEntity.BodyBuilder response = ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED);
        if (ex.getSupportedHttpMethods() != null) {
            response.allow(ex.getSupportedHttpMethods().toArray(new org.springframework.http.HttpMethod[0]));
        }
        return response.body(error);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<CustomErrorTemplate> handleMethodArgumentNotValidException(MethodArgumentNotValidException ex, WebRequest request){
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .collect(Collectors.joining(", ")); // Programación funcional
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), msg, request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    // Archivo o petición por encima de los límites de spring.servlet.multipart, o cuerpo multipart mal formado.
    // Se captura la clase padre: con resolve-lazily Spring no lanza MaxUploadSizeExceededException (su subclase),
    // sino una MultipartException que la envuelve
    @ExceptionHandler(MultipartException.class)
    public ResponseEntity<CustomErrorTemplate> handleMultipartException(MultipartException ex, WebRequest request) {
        log.warn("Invalid multipart request: {}", ex.getMostSpecificCause().getMessage());
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), "INVALID MULTIPART REQUEST OR UPLOAD SIZE EXCEEDED", request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<CustomErrorTemplate> handleMissingServletRequestPartException(MissingServletRequestPartException ex, WebRequest request) {
        String msg = "MISSING REQUEST PART: " + ex.getRequestPartName();
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), msg, request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<CustomErrorTemplate> handleHttpMediaTypeNotSupportedException(HttpMediaTypeNotSupportedException ex, WebRequest request) {
        String msg = "UNSUPPORTED MEDIA TYPE: " + ex.getContentType();
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), msg, request.getDescription(false));
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE).body(error);
    }

    /*// También es válido como handleMethodArgumentNotValidException
    @Override
    protected @Nullable ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        //return super.handleMethodArgumentNotValid(ex, headers, status, request);
        CustomErrorTemplate error = new CustomErrorTemplate(LocalDateTime.now(), ex.getMessage(), request.getDescription(false));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(error);
    }*/
}
