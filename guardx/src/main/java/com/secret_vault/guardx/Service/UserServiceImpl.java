package com.secret_vault.guardx.Service;

import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.secret_vault.guardx.DTO.BehaviourSampleDto;
import com.secret_vault.guardx.DTO.LoginDto;
import com.secret_vault.guardx.DTO.RegisterDto;
import com.secret_vault.guardx.DTO.SecurityQuestionVerificationDto;
import com.secret_vault.guardx.Entity.Users;
import com.secret_vault.guardx.Repository.UserRepository;


@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userdb;


    private final RestTemplate restTemplate;

    public UserServiceImpl(RestTemplate restTemplate){
        this.restTemplate=restTemplate;
    }

    @Override
    public String registerUser(RegisterDto registerDto) {
        Users user=new Users();
        user.setUserEmail(registerDto.getUserEmail());
        user.setPassword(registerDto.getPassword());
        user.setSecurityQuestion(registerDto.getSecurityQuestion());
        user.setSecurityQuestionAnswer(registerDto.getSecurityQuestionAnswer());
        userdb.save(user);

        return "Success";
        
    }

    @SuppressWarnings({ "rawtypes", "unchecked" })
    @Override
    public Map<String,Object> loginUser(LoginDto loginDto) {
        Users user=userdb.findByUserEmail(loginDto.getUserEmail());
        if(user.getPassword().equals(loginDto.getPassword())){
            String pythonUrl="http://localhost:5000/api/authenticate";

        Map<String,Object> body=Map.of(
            "sessionId","user123",
            "features",loginDto.getFeatures()

        );

        HttpHeaders headers=new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(body, headers);

        ResponseEntity<Map> response =
                restTemplate.postForEntity(pythonUrl, request, Map.class);

                Map<String, Object> responseBody = response.getBody();

if (responseBody == null) {
    throw new RuntimeException("Python service returned empty response");
}

responseBody.put("userId", user.getId());

        return responseBody;
        }

        Map<String,Object> failed=new HashMap<>();
        failed.put("Status","failed");
        return failed;
    }

    @SuppressWarnings({ "rawtypes", "unchecked" })
    @Override
    public Map<String, Object> enrollBehaviouralSample(BehaviourSampleDto behaviourSampleDto) {
        String pythonUrl="http://localhost:5000/api/enroll";

        Map<String,Object> body=Map.of(
            "sessionId",behaviourSampleDto.getSessionId(),
            "features",behaviourSampleDto.getFeatures()

        );

        HttpHeaders headers=new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(body, headers);

        ResponseEntity<Map> response =
                restTemplate.postForEntity(pythonUrl, request, Map.class);

        return response.getBody();
    }

    @Override
    public String getSecurityQuestion(Long userId) {
        Users user= userdb.findById(userId).get();
        return user.getSecurityQuestion();
    }

    @Override
    public String verifySecurityQuestion(SecurityQuestionVerificationDto securityQuestionVerificationDto) {
        Users user= userdb.findById(securityQuestionVerificationDto.getUserId()).get();
        if(user.getSecurityQuestionAnswer().equals(securityQuestionVerificationDto.getSecurityQuestionAnswer())) return "success";
        return "failed";
    }

}
