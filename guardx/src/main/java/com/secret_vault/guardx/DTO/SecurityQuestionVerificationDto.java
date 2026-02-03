package com.secret_vault.guardx.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SecurityQuestionVerificationDto {
    private Long userId;
    private String securityQuestion;
    private String securityQuestionAnswer;
}
