package com.secret_vault.guardx.Controller;

import org.springframework.web.bind.annotation.RestController;

import com.secret_vault.guardx.DTO.BehaviourSampleDto;
import com.secret_vault.guardx.DTO.LoginDto;
import com.secret_vault.guardx.DTO.RegisterDto;
import com.secret_vault.guardx.DTO.SecurityQuestionVerificationDto;
import com.secret_vault.guardx.Service.UserService;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;


@CrossOrigin(origins = "http://localhost:5500")
@RestController
public class UserController {

    @Autowired
    private UserService userService;

    @PostMapping("/register")
    public String registerUser(@RequestBody RegisterDto registerDto) {
        return userService.registerUser(registerDto);
    }

    @PostMapping("/login")
    public Map<String, Object> loginUser(@RequestBody LoginDto loginDto) {
        return userService.loginUser(loginDto);
    }

    @PostMapping("/enroll")
    public Map<String, Object> enrollBehaviourSample(@RequestBody BehaviourSampleDto behaviourSampleDto) {
        return userService.enrollBehaviouralSample(behaviourSampleDto);
    }

    @GetMapping("/get-security-question")
    public String getSecurityQuestion(@RequestParam Long userId) {
        return userService.getSecurityQuestion(userId);
    }

    @PostMapping("/verify-security-question")
    public String verifySecurityQuestion(@RequestBody SecurityQuestionVerificationDto securityQuestionVerificationDto) {
        return userService.verifySecurityQuestion(securityQuestionVerificationDto);
    }
    
    
    
    
    
    
}
