package com.secret_vault.guardx.Entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(
    name="tbl_users",
    uniqueConstraints = @UniqueConstraint(columnNames = { "userEmail" })
)
public class Users {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    
    private String userEmail;
    private String password;
    private String securityQuestion;
    private String securityQuestionAnswer;
    private String userBehaviourLink;
    private String userMlLink;
    private String userQuantumLink;


}
