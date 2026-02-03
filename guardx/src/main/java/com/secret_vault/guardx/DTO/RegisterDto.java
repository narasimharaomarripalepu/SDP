package com.secret_vault.guardx.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterDto {
    private String userEmail;
    private String password;
    private String securityQuestion;
    private String securityQuestionAnswer;
}
