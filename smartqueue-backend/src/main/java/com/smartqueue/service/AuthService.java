package com.smartqueue.service;

import com.smartqueue.entity.Role;
import com.smartqueue.entity.User;
import com.smartqueue.repository.UserRepository;
import com.smartqueue.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public Map<String, Object> registerStudent(String name, String email, String rollNumber, String password) {
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (rollNumber != null && !rollNumber.isBlank() && userRepository.existsByRollNumber(rollNumber)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Roll number is already registered");
        }
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setRollNumber(rollNumber);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(Role.STUDENT);
        user.setActive(true);
        User saved = userRepository.save(user);
        return authPayload(saved);
    }

    public Map<String, Object> login(String email, String password) {
        if (email == null || password == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        User user = userRepository.findByEmail(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!user.isActive() || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return authPayload(user);
    }

    public Map<String, Object> me(User user) {
        return userMap(user);
    }

    private Map<String, Object> authPayload(User user) {
        String token = jwtService.generateToken(user);
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("token", token);
        payload.put("accessToken", token);
        payload.put("user", userMap(user));
        return payload;
    }

    public Map<String, Object> userMap(User user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId());
        map.put("name", user.getName());
        map.put("email", user.getEmail());
        map.put("rollNumber", user.getRollNumber());
        map.put("role", user.getRole().name());
        map.put("active", user.isActive());
        map.put("assignedServiceId", user.getAssignedServiceId());
        return map;
    }
}
