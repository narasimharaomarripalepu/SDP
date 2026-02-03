package com.secret_vault.guardx.DTO;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BehaviourSampleDto {
    private String sessionId;
    private String sampleIndex;
    private List<Double> features;
}
