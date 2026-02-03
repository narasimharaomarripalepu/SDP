package com.secret_vault.guardx.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.secret_vault.guardx.Entity.Users;

@Repository
public interface UserRepository extends JpaRepository<Users, Long> {

    Users findByUserEmail(String userEmail);

}
