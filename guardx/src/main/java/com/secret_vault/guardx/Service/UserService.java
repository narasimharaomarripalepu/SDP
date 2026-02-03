package com.secret_vault.guardx.Service;

import java.util.Map;

import com.secret_vault.guardx.DTO.BehaviourSampleDto;
import com.secret_vault.guardx.DTO.LoginDto;
import com.secret_vault.guardx.DTO.RegisterDto;
import com.secret_vault.guardx.DTO.SecurityQuestionVerificationDto;

public interface UserService {

    String registerUser(RegisterDto registerDto);

    Map<String, Object> loginUser(LoginDto loginDto);

    Map<String, Object> enrollBehaviouralSample(BehaviourSampleDto behaviourSampleDto);

    String getSecurityQuestion(Long userId);

    String verifySecurityQuestion(SecurityQuestionVerificationDto securityQuestionVerificationDto);

}
