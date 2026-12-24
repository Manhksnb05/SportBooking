package com.sportbook.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sportbook.dto.request.FieldOptionRequestDto;
import com.sportbook.dto.request.OwnerRegisterRequest;
import com.sportbook.entity.*;
import com.sportbook.repository.*;
import com.sportbook.service.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/Owner")
public class OwnerController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private OwnerRegistrationRequestRepository ownerRegistrationRequestRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private RegistrationFieldOptionRepository registrationFieldOptionRepository;

    @Autowired
    private FileStorageService fileStorageService;

    @Autowired
    private ObjectMapper objectMapper;

    @PostMapping("/register")
    public ResponseEntity<?> registerOwner(
            @RequestParam(value = "ownerData", required = false) String ownerDataJson,
            @RequestParam(value = "fieldOptions", required = false) String fieldOptionsJson,
            @RequestParam(value = "businessLicense", required = false) MultipartFile businessLicense,
            @ModelAttribute OwnerRegisterRequest dto, // Fallback if submitted as form data
            MultipartHttpServletRequest request) {
        
        try {
            // Handle both JSON string and Form Data
            if (ownerDataJson != null && !ownerDataJson.isEmpty()) {
                dto = objectMapper.readValue(ownerDataJson, OwnerRegisterRequest.class);
            }

            // 1. Create User
            if (userRepository.findByEmail(dto.getEmail()).isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("Status", "Error", "Message", "User already exists!"));
            }

            String passwordToUse = (dto.getPassword() == null || dto.getPassword().isEmpty()) ? UUID.randomUUID().toString() + "aA1@" : dto.getPassword();
            User user = User.builder()
                    .email(dto.getEmail())
                    .username(dto.getEmail())
                    .fullName(dto.getFullName())
                    .phoneNumber(dto.getPhoneNumber())
                    .address(dto.getAddress())
                    .passwordHash(passwordEncoder.encode(passwordToUse))
                    .roles(java.util.Set.of(Role.USER)) // Initially user role, owner assigned upon approval
                    .build();
            userRepository.save(user);

            // 2. Save Business License File if any
            String businessLicenseUrl = null;
            if (businessLicense != null && !businessLicense.isEmpty()) {
                businessLicenseUrl = fileStorageService.storeFile(businessLicense, "licenses");
            } else if (dto.getBusinessLicense() != null && !dto.getBusinessLicense().isEmpty()) {
                businessLicenseUrl = fileStorageService.storeFile(dto.getBusinessLicense(), "licenses");
            }

            // 3. Create Request
            OwnerRegistrationRequest registrationRequest = OwnerRegistrationRequest.builder()
                    .user(user)
                    .fieldName(dto.getFieldName() == null || dto.getFieldName().isEmpty() ? dto.getFullName() : dto.getFieldName())
                    .address(dto.getAddress())
                    .contactPhone(dto.getPhoneNumber())
                    .businessLicenseUrl(businessLicenseUrl)
                    .status("Pending")
                    .build();

            ownerRegistrationRequestRepository.save(registrationRequest);

            // 4. Parse FieldOptionsJson
            String optionsJsonToParse = fieldOptionsJson != null ? fieldOptionsJson : dto.getFieldOptionsJson();
            if (optionsJsonToParse != null && !optionsJsonToParse.isEmpty()) {
                List<FieldOptionRequestDto> optionsList = objectMapper.readValue(optionsJsonToParse, new TypeReference<List<FieldOptionRequestDto>>() {});
                
                for (int i = 0; i < optionsList.size(); i++) {
                    FieldOptionRequestDto opt = optionsList.get(i);
                    
                    // Find Category ID
                    Category cat = categoryRepository.findByName(opt.getCategory()).orElse(null);
                    if (cat == null) {
                        cat = new Category();
                        cat.setName(opt.getCategory());
                        cat = categoryRepository.save(cat);
                    }

                    // Check if there are images for this option
                    List<String> imageUrls = new ArrayList<>();
                    List<MultipartFile> files = request.getFiles("images_option_" + i);
                    if (files != null) {
                        for (MultipartFile file : files) {
                            if (!file.isEmpty()) {
                                String savedUrl = fileStorageService.storeFile(file, "fields");
                                imageUrls.add(savedUrl);
                            }
                        }
                    }
                    String imageUrl = imageUrls.isEmpty() ? null : String.join(",", imageUrls);

                    RegistrationFieldOption regOpt = RegistrationFieldOption.builder()
                            .request(registrationRequest)
                            .category(cat)
                            .quantity(opt.getQuantity())
                            .price(opt.getPrice())
                            .imageUrl(imageUrl)
                            .operatingHours(opt.getOperatingHours())
                            .build();
                    registrationFieldOptionRepository.save(regOpt);
                }
            }

            return ResponseEntity.ok(Map.of("Status", "Success", "Message", "Owner registration submitted successfully."));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("Status", "Error", "Message", e.getMessage()));
        }
    }
}
