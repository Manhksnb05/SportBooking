package com.sportbook.controller;

import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.dto.request.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;
import org.springframework.web.multipart.MultipartFile;
import java.util.*;

@RestController
@RequestMapping("/api/Fields")
public class FieldController {
    private final FieldRepository fieldRepository;

    public FieldController(FieldRepository fieldRepository) {
        this.fieldRepository = fieldRepository;
    }

    private String getUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        if (auth.getPrincipal() instanceof com.sportbook.security.CustomUserDetails cud) {
            return cud.getId();
        }
        return auth.getName();
    }

    @GetMapping
    public ResponseEntity<?> getFields(@RequestParam(required = false) String search, 
                                     @RequestParam(required = false) Integer categoryId,
                                     @RequestParam(required = false) Double minPrice, 
                                     @RequestParam(required = false) Double maxPrice) {
        return ResponseEntity.ok(fieldRepository.findAll());
    }

    @GetMapping("/owner-fields")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<?> getOwnerFields() {
        String userId = getUserId();
        return ResponseEntity.ok(fieldRepository.findByOwnerId(userId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getField(@PathVariable Integer id) {
        Optional<Field> field = fieldRepository.findById(id);
        return field.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/check-address")
    public ResponseEntity<?> checkAddress(@RequestParam String address) {
        boolean exists = fieldRepository.existsByAddress(address);
        Map<String, Boolean> res = new HashMap<>();
        res.put("exists", exists);
        return ResponseEntity.ok(res);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createField(@RequestPart("data") Field field, 
                                       @RequestPart(value = "files", required = false) List<MultipartFile> files) {
        fieldRepository.save(field);
        return ResponseEntity.status(HttpStatus.CREATED).body(field);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateField(@PathVariable Integer id, 
                                       @RequestPart("data") Field model, 
                                       @RequestPart(value = "files", required = false) List<MultipartFile> files) {
        Optional<Field> fieldOpt = fieldRepository.findById(id);
        if (fieldOpt.isEmpty()) return ResponseEntity.notFound().build();
        Field field = fieldOpt.get();
        field.setName(model.getName());
        field.setAddress(model.getAddress());
        field.setDescription(model.getDescription());
        fieldRepository.save(field);
        return ResponseEntity.ok(field);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteField(@PathVariable Integer id) {
        if (!fieldRepository.existsById(id)) return ResponseEntity.notFound().build();
        fieldRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
