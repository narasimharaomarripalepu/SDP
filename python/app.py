"""
================================================
QUANTUM BIOMETRIC SYSTEM
    MODULE 2: DATA WAREHOUSE - Keystroke Dynamics Storage
    MODULE 3: CLASSICAL ML LAYER - IsolationForest Authentication
    MODULE 4: QUANTUM CORE - Swap Test Fidelity Comparison
================================================

Endpoints:
    POST /api/enroll       - Store 31-feature keystroke vector
    GET  /api/status       - Get enrollment count and system status
    POST /api/authenticate - Authenticate with classical + quantum scores

Storage: user_profile.csv (31 columns for biometric features)
ML Model: IsolationForest (n_estimators=100, contamination=0.01)
Quantum: 7-qubit Swap Test circuit (Qiskit AerSimulator, 1024 shots)
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import csv
import os
from datetime import datetime
import numpy as np
from sklearn.ensemble import IsolationForest
import pandas as pd

# Qiskit imports for Module 4: Quantum Core
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister
from qiskit_aer import AerSimulator
from qiskit import transpile

app = Flask(__name__)

# Enable CORS for frontend communication
CORS(app, resources={
    r"/api/*": {
        "origins": ["*"],  # Allow all origins for development
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

# Configuration
DATA_FILE = 'user_profile.csv'

# Define the 31 column headers for the feature vector
FEATURE_HEADERS = [
    # 11 Hold Times (H1-H11, where H11 is Enter key)
    'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11_Enter',
    # 10 Up-Down Latencies
    'UD1', 'UD2', 'UD3', 'UD4', 'UD5', 'UD6', 'UD7', 'UD8', 'UD9', 'UD10',
    # 10 Down-Down Latencies
    'DD1', 'DD2', 'DD3', 'DD4', 'DD5', 'DD6', 'DD7', 'DD8', 'DD9', 'DD10'
]

# Additional metadata columns
METADATA_HEADERS = ['timestamp', 'session_id']
ALL_HEADERS = METADATA_HEADERS + FEATURE_HEADERS

# ============================================================
# MODULE 3: CLASSICAL ML LAYER - Global Model Configuration
# ============================================================
# Global IsolationForest model (trained once at startup)
isolation_forest_model = None


from sklearn.preprocessing import MinMaxScaler

# ============================================================
# CMU KEYSTROKE DYNAMICS DATASET CONFIGURATION
# ============================================================
CMU_DATASET_FILE = 'DSL-StrongPasswordData.xls'
CMU_TARGET_PASSWORD = '.tie5Roanl'

# CMU Dataset column mapping to our feature headers
# The CMU dataset uses a different naming convention for the password ".tie5Roanl"
# We map: H.period, H.t, H.i, H.e, H.five, H.Shift.r, H.o, H.a, H.n, H.l, H.Return
#         to H1, H2, ..., H11_Enter
CMU_COLUMN_MAPPING = {
    # Hold Times (H1-H11_Enter)
    'H.period': 'H1',
    'H.t': 'H2', 
    'H.i': 'H3',
    'H.e': 'H4',
    'H.five': 'H5',
    'H.Shift.r': 'H6',
    'H.o': 'H7',
    'H.a': 'H8',
    'H.n': 'H9',
    'H.l': 'H10',
    'H.Return': 'H11_Enter',
    # Up-Down Latencies (UD1-UD10)
    'UD.period.t': 'UD1',
    'UD.t.i': 'UD2',
    'UD.i.e': 'UD3',
    'UD.e.five': 'UD4',
    'UD.five.Shift.r': 'UD5',
    'UD.Shift.r.o': 'UD6',
    'UD.o.a': 'UD7',
    'UD.a.n': 'UD8',
    'UD.n.l': 'UD9',
    'UD.l.Return': 'UD10',
    # Down-Down Latencies (DD1-DD10)
    'DD.period.t': 'DD1',
    'DD.t.i': 'DD2',
    'DD.i.e': 'DD3',
    'DD.e.five': 'DD4',
    'DD.five.Shift.r': 'DD5',
    'DD.Shift.r.o': 'DD6',
    'DD.o.a': 'DD7',
    'DD.a.n': 'DD8',
    'DD.n.l': 'DD9',
    'DD.l.Return': 'DD10'
}

# Global scaler for consistent scaling across training and inference
global_scaler = None


def load_cmu_dataset():
    """
    Load and preprocess the CMU Keystroke Dynamics Dataset.
    
    Steps:
        1. Load the CSV file
        2. Filter for the target password (.tie5Roanl)
        3. Map CMU columns to our feature headers
        4. Convert from seconds to milliseconds (CMU uses seconds)
    
    Returns:
        DataFrame with our feature headers or None if file not found
    """
    try:
        if not os.path.exists(CMU_DATASET_FILE):
            print(f"[CMU] Dataset file '{CMU_DATASET_FILE}' not found.")
            return None
        
        # Load the full CMU dataset (Excel format)
        print(f"[CMU] Loading Excel file: {CMU_DATASET_FILE}")
        cmu_df = pd.read_excel(CMU_DATASET_FILE)
        print(f"[CMU] Loaded dataset with {len(cmu_df)} total samples")
        
        # Filter for our target password
        cmu_filtered = cmu_df[cmu_df['password'] == CMU_TARGET_PASSWORD].copy()
        print(f"[CMU] Filtered to {len(cmu_filtered)} samples for password '{CMU_TARGET_PASSWORD}'")
        
        if len(cmu_filtered) == 0:
            print("[CMU] No samples found for target password.")
            return None
        
        # Extract only the columns we need and rename them
        cmu_features = pd.DataFrame()
        
        for cmu_col, our_col in CMU_COLUMN_MAPPING.items():
            if cmu_col in cmu_filtered.columns:
                # CMU data is in seconds, convert to milliseconds (our format)
                cmu_features[our_col] = cmu_filtered[cmu_col].values * 1000
            else:
                print(f"[CMU WARNING] Column '{cmu_col}' not found in dataset")
                cmu_features[our_col] = 0
        
        # Reorder columns to match our FEATURE_HEADERS
        cmu_features = cmu_features[FEATURE_HEADERS]
        
        print(f"[CMU] ✓ Successfully mapped {len(cmu_features)} impostor samples")
        print(f"[CMU]   - Sample means: H1={cmu_features['H1'].mean():.2f}ms, UD1={cmu_features['UD1'].mean():.2f}ms")
        
        return cmu_features
        
    except Exception as e:
        print(f"[CMU ERROR] Failed to load dataset: {str(e)}")
        return None


def train_isolation_forest():
    """
    Train the IsolationForest model using Hybrid Reference Training Strategy.
    
    HYBRID REFERENCE STRATEGY:
        1. Load CMU dataset (impostor reference) + Live user data
        2. Fit MinMaxScaler on COMBINED data (global scaling)
        3. Train IsolationForest ONLY on Live user data (one-class learning)
        4. Validate separation by scoring CMU data (should be anomalies)
    
    This ensures:
        - Live data is the "normal" baseline
        - CMU data serves as impostor reference for validation
        - Global scaling prevents live samples from being out-of-bounds
    
    Configuration:
        n_estimators=100: Number of base trees (robust anomaly detection)
        contamination=0.01: Very strict (1% expected anomalies)
    
    Returns:
        Trained IsolationForest model or None if training failed
    """
    global isolation_forest_model, global_scaler
    
    try:
        # ============================================================
        # STEP 1: DATA INGESTION - Load Live User Data
        # ============================================================
        if not os.path.exists(DATA_FILE):
            print("[ML] No training data found. Model not trained.")
            return None
        
        live_df = pd.read_csv(DATA_FILE)
        
        if len(live_df) < 5:
            print(f"[ML] Insufficient samples ({len(live_df)}). Need at least 5 for training.")
            return None
        
        # Extract only the 31 feature columns (exclude timestamp and session_id)
        live_data = live_df[FEATURE_HEADERS].values
        print(f"[ML] Loaded {len(live_data)} LIVE user samples")
        
        # ============================================================
        # STEP 2: DATA INGESTION - Load CMU Impostor Reference
        # ============================================================
        cmu_data = load_cmu_dataset()
        use_hybrid_strategy = cmu_data is not None and len(cmu_data) > 0
        
        if use_hybrid_strategy:
            cmu_features = cmu_data.values
            print(f"[ML] ✓ HYBRID REFERENCE mode activated")
            print(f"[ML]   - Live samples: {len(live_data)}")
            print(f"[ML]   - CMU impostor samples: {len(cmu_features)}")
        else:
            print("[ML] ⚠ CMU dataset not available. Using STANDARD training mode.")
            cmu_features = None
        
        # ============================================================
        # STEP 3: GLOBAL SCALING (Crucial for Hybrid Strategy)
        # ============================================================
        global_scaler = MinMaxScaler(feature_range=(0, 1))
        
        if use_hybrid_strategy:
            # Fit scaler on COMBINED data to ensure consistent bounds
            combined_data = np.vstack([live_data, cmu_features])
            global_scaler.fit(combined_data)
            print(f"[ML] Global scaler fitted on COMBINED data ({len(combined_data)} samples)")
            
            # Transform both datasets
            live_scaled = global_scaler.transform(live_data)
            cmu_scaled = global_scaler.transform(cmu_features)
        else:
            # Fallback: fit/transform only on live data
            live_scaled = global_scaler.fit_transform(live_data)
            cmu_scaled = None
        
        print(f"[ML] Feature scaling complete. Shape: {live_scaled.shape}")
        
        # ============================================================
        # STEP 4: TRAINING - One-Class Learning on Live Data ONLY
        # ============================================================
        print(f"[ML] Training IsolationForest on LIVE data only ({len(live_scaled)} samples)...")
        
        isolation_forest_model = IsolationForest(
            n_estimators=100,      # Number of trees
            contamination=0.01,    # Very strict - only 1% expected anomalies
            random_state=42,       # Reproducibility
            n_jobs=-1              # Use all CPU cores
        )
        
        # Train ONLY on live user data (one-class learning)
        isolation_forest_model.fit(live_scaled)
        
        print("[ML] ✓ IsolationForest model trained successfully!")
        print(f"[ML]   - Estimators: 100")
        print(f"[ML]   - Contamination: 0.01 (1%)")
        print(f"[ML]   - Training samples: {len(live_scaled)} (LIVE only)")
        
        # ============================================================
        # STEP 5: DYNAMIC THRESHOLDING - Separation Validation
        # ============================================================
        if use_hybrid_strategy and cmu_scaled is not None:
            print("\n" + "="*60)
            print("           SEPARATION REPORT - Model Validation")
            print("="*60)
            
            # Score the live data (should be positive/normal)
            live_scores = isolation_forest_model.decision_function(live_scaled)
            live_predictions = isolation_forest_model.predict(live_scaled)
            live_avg_score = np.mean(live_scores)
            live_inliers = np.sum(live_predictions == 1)
            
            # Score the CMU impostor data (should be negative/anomalies)
            cmu_scores = isolation_forest_model.decision_function(cmu_scaled)
            cmu_predictions = isolation_forest_model.predict(cmu_scaled)
            cmu_avg_score = np.mean(cmu_scores)
            cmu_outliers = np.sum(cmu_predictions == -1)
            
            # Calculate separation metrics
            score_separation = live_avg_score - cmu_avg_score
            impostor_detection_rate = (cmu_outliers / len(cmu_predictions)) * 100
            genuine_acceptance_rate = (live_inliers / len(live_predictions)) * 100
            
            print(f"\n  📊 LIVE USER (Genuine) Statistics:")
            print(f"     • Average Score: {live_avg_score:.4f}")
            print(f"     • Min Score: {np.min(live_scores):.4f}")
            print(f"     • Max Score: {np.max(live_scores):.4f}")
            print(f"     • Classified as Inliers: {live_inliers}/{len(live_predictions)} ({genuine_acceptance_rate:.1f}%)")
            
            print(f"\n  👤 CMU IMPOSTORS Statistics:")
            print(f"     • Average Score: {cmu_avg_score:.4f}")
            print(f"     • Min Score: {np.min(cmu_scores):.4f}")
            print(f"     • Max Score: {np.max(cmu_scores):.4f}")
            print(f"     • Classified as Outliers: {cmu_outliers}/{len(cmu_predictions)} ({impostor_detection_rate:.1f}%)")
            
            print(f"\n  🎯 SEPARATION METRICS:")
            print(f"     • Score Gap (Live - CMU): {score_separation:.4f}")
            print(f"     • Impostor Detection Rate: {impostor_detection_rate:.1f}%")
            print(f"     • Genuine Acceptance Rate: {genuine_acceptance_rate:.1f}%")
            
            # Quality assessment
            if score_separation > 0.1 and impostor_detection_rate > 80:
                print(f"\n  ✅ EXCELLENT: Strong separation between genuine user and impostors!")
            elif score_separation > 0.05 and impostor_detection_rate > 60:
                print(f"\n  ⚠️ MODERATE: Reasonable separation. Consider collecting more enrollment samples.")
            else:
                print(f"\n  ❌ WEAK: Poor separation. Model may need more diverse training data.")
            
            print("="*60 + "\n")
        
        return isolation_forest_model
        
    except Exception as e:
        print(f"[ML ERROR] Failed to train model: {str(e)}")
        import traceback
        traceback.print_exc()
        return None


def calculate_trust_score(raw_anomaly_score):
    """
    Convert raw IsolationForest anomaly score to a 0.0-1.0 Trust Score.
    
    Uses Sigmoid function for smooth mapping:
        trust_score = 1 / (1 + exp(-raw_score * 10))
    
    Raw score interpretation:
        - Positive scores → More "normal" (higher trust)
        - Negative scores → More "anomalous" (lower trust)
    
    Args:
        raw_anomaly_score: Raw score from model.decision_function()
        
    Returns:
        Trust score between 0.0 (untrusted) and 1.0 (fully trusted)
    """
    # Sigmoid scaling with factor of 10 for better spread
    trust_score = 1 / (1 + np.exp(-raw_anomaly_score * 10))
    
    # Ensure bounds
    return float(np.clip(trust_score, 0.0, 1.0))


# ============================================================
# MODULE 4: QUANTUM CORE - Swap Test Fidelity Comparison
# ============================================================
"""
Quantum Authentication using Swap Test:
    - Encodes biometric features as quantum states
    - Compares Live attempt against Master Template
    - Returns Fidelity score (0.0 to 1.0)

Architecture:
    - 7 Qubits: 1 Ancilla + 3 Template + 3 Live
    - 31 features compressed into 3 qubits using RY/RZ rotations
    - Swap Test measures quantum state overlap (fidelity)
"""

# Global quantum variables
master_template = None  # Mean vector of enrolled samples
template_angles = None  # Pre-computed normalized angles for template
quantum_simulator = None  # Qiskit AerSimulator instance


def initialize_quantum_core():
    """
    Initialize the Quantum Core module.
    
    Steps:
        1. Load all enrolled samples from user_profile.csv
        2. Calculate the Mean Vector (Master Template)
        3. Pre-compute normalized angles for the template
        4. Initialize the quantum simulator
    
    Returns:
        True if initialization successful, False otherwise
    """
    global master_template, template_angles, quantum_simulator
    
    try:
        # Check if data file exists
        if not os.path.exists(DATA_FILE):
            print("[QUANTUM] No enrollment data found. Quantum core not initialized.")
            return False
        
        # Load enrollment data
        df = pd.read_csv(DATA_FILE)
        
        if len(df) < 5:
            print(f"[QUANTUM] Insufficient samples ({len(df)}). Need at least 5.")
            return False
        
        # Extract feature columns
        feature_data = df[FEATURE_HEADERS].values
        
        # Calculate Mean Vector (Master Template)
        master_template = np.mean(feature_data, axis=0)
        
        print(f"[QUANTUM] Master Template computed from {len(feature_data)} samples")
        print(f"[QUANTUM]   Mean vector shape: {master_template.shape}")
        print(f"[QUANTUM]   Sample values: [{master_template[0]:.2f}, {master_template[1]:.2f}, ...]")
        
        # Pre-compute template angles
        template_angles = normalize_to_angles(master_template, feature_data)
        
        # Initialize quantum simulator
        quantum_simulator = AerSimulator()
        
        print("[QUANTUM] ✓ Quantum Core initialized successfully!")
        print(f"[QUANTUM]   - Simulator: AerSimulator")
        print(f"[QUANTUM]   - Qubits: 7 (1 Ancilla + 3 Template + 3 Live)")
        print(f"[QUANTUM]   - Shots: 1024")
        
        return True
        
    except Exception as e:
        print(f"[QUANTUM ERROR] Initialization failed: {str(e)}")
        return False


def normalize_to_angles(features, all_samples=None):
    """
    Normalize 31 features to angles in [0, π] using Min-Max scaling.
    
    Formula: angle = (value - min) / (max - min) * π
    
    Args:
        features: 31-element feature vector
        all_samples: Optional array of all samples for computing min/max
                     If None, uses features min/max (for live attempts)
    
    Returns:
        31-element array of angles in [0, π]
    """
    features = np.array(features)
    
    if all_samples is not None:
        # Use global min/max from all enrolled samples
        all_samples = np.array(all_samples)
        min_vals = np.min(all_samples, axis=0)
        max_vals = np.max(all_samples, axis=0)
    else:
        # Load from file to get consistent scaling
        if os.path.exists(DATA_FILE):
            df = pd.read_csv(DATA_FILE)
            all_data = df[FEATURE_HEADERS].values
            min_vals = np.min(all_data, axis=0)
            max_vals = np.max(all_data, axis=0)
        else:
            # Fallback: use feature's own range
            min_vals = np.min(features)
            max_vals = np.max(features)
    
    # Avoid division by zero
    range_vals = max_vals - min_vals
    range_vals = np.where(range_vals == 0, 1, range_vals)
    
    # Min-Max scaling to [0, 1], then scale to [0, π]
    normalized = (features - min_vals) / range_vals
    angles = normalized * np.pi
    
    # Clip to ensure bounds
    return np.clip(angles, 0, np.pi)


def compress_features_to_angles(angles_31):
    """
    Compress 31 feature angles into 6 angles for 3 qubits.
    
    Each qubit gets 2 angles (θ for RY, φ for RZ):
        - Qubit 0: Features 0-10 (Hold Times) → averaged into θ₀, φ₀
        - Qubit 1: Features 11-20 (UD Latencies) → averaged into θ₁, φ₁  
        - Qubit 2: Features 21-30 (DD Latencies) → averaged into θ₂, φ₂
    
    Returns:
        List of 6 angles: [θ₀, φ₀, θ₁, φ₁, θ₂, φ₂]
    """
    angles = np.array(angles_31)
    
    # Split into 3 groups corresponding to feature types
    hold_times = angles[0:11]      # H1-H11 (11 features)
    ud_latencies = angles[11:21]   # UD1-UD10 (10 features)
    dd_latencies = angles[21:31]   # DD1-DD10 (10 features)
    
    # Compress each group into θ (RY rotation) and φ (RZ rotation)
    # θ = mean of odd indices, φ = mean of even indices
    compressed = [
        np.mean(hold_times[::2]),      # θ₀: avg of H1, H3, H5, ...
        np.mean(hold_times[1::2]),     # φ₀: avg of H2, H4, H6, ...
        np.mean(ud_latencies[::2]),    # θ₁: avg of UD1, UD3, UD5, ...
        np.mean(ud_latencies[1::2]),   # φ₁: avg of UD2, UD4, UD6, ...
        np.mean(dd_latencies[::2]),    # θ₂: avg of DD1, DD3, DD5, ...
        np.mean(dd_latencies[1::2]),   # φ₂: avg of DD2, DD4, DD6, ...
    ]
    
    return compressed


def build_swap_test_circuit(template_compressed, live_compressed):
    """
    Build a 7-qubit Swap Test circuit.
    
    Circuit Layout:
        q[0]: Ancilla qubit (measured to determine similarity)
        q[1-3]: Template register (encodes Master Template)
        q[4-6]: Live register (encodes Live Attempt)
    
    Encoding:
        Each qubit encoded with RY(θ) and RZ(φ) gates
    
    Swap Test Algorithm:
        1. H(ancilla)           - Put ancilla in superposition
        2. CSWAP(ancilla, T, L) - Controlled swap between registers
        3. H(ancilla)           - Interfere to reveal similarity
        4. Measure ancilla      - P(0) = (1 + |⟨ψ|φ⟩|²) / 2
    
    Args:
        template_compressed: 6 angles for template (3 qubits × 2 rotations)
        live_compressed: 6 angles for live attempt
        
    Returns:
        QuantumCircuit ready for execution
    """
    # Create registers
    ancilla = QuantumRegister(1, 'ancilla')
    template_reg = QuantumRegister(3, 'template')
    live_reg = QuantumRegister(3, 'live')
    classical = ClassicalRegister(1, 'measure')
    
    # Build circuit
    qc = QuantumCircuit(ancilla, template_reg, live_reg, classical)
    
    # ====== STEP 1: Encode Template State ======
    for i in range(3):
        theta = template_compressed[i * 2]      # RY angle
        phi = template_compressed[i * 2 + 1]    # RZ angle
        qc.ry(theta, template_reg[i])
        qc.rz(phi, template_reg[i])
    
    qc.barrier(label='Template Encoded')
    
    # ====== STEP 2: Encode Live State ======
    for i in range(3):
        theta = live_compressed[i * 2]
        phi = live_compressed[i * 2 + 1]
        qc.ry(theta, live_reg[i])
        qc.rz(phi, live_reg[i])
    
    qc.barrier(label='Live Encoded')
    
    # ====== STEP 3: Swap Test ======
    # Hadamard on ancilla
    qc.h(ancilla[0])
    
    qc.barrier(label='Swap Test Start')
    
    # Controlled-SWAP (CSWAP) between template and live registers
    for i in range(3):
        qc.cswap(ancilla[0], template_reg[i], live_reg[i])
    
    qc.barrier(label='After CSWAP')
    
    # Final Hadamard on ancilla
    qc.h(ancilla[0])
    
    # ====== STEP 4: Measure Ancilla ======
    qc.measure(ancilla[0], classical[0])
    
    return qc


def calculate_fidelity(counts, shots=1024):
    """
    Calculate Fidelity from Swap Test measurement results.
    
    Formula: F = 2 * P(0) - 1
    
    Where P(0) is the probability of measuring ancilla in |0⟩ state.
    
    Interpretation:
        - F = 1.0: Perfect match (identical states)
        - F = 0.5: Random/orthogonal states
        - F = 0.0: Completely different
    
    Args:
        counts: Dictionary of measurement results {'0': count, '1': count}
        shots: Total number of shots (default 1024)
        
    Returns:
        Fidelity value between 0.0 and 1.0
    """
    # Get count of ancilla being |0⟩
    count_0 = counts.get('0', 0)
    
    # Calculate probability
    p_0 = count_0 / shots
    
    # Calculate fidelity: F = 2 * P(0) - 1
    fidelity = 2 * p_0 - 1
    
    # Clip to valid range [0, 1]
    return float(np.clip(fidelity, 0.0, 1.0))


def get_quantum_score(live_features):
    """
    Get quantum fidelity score for a live authentication attempt.
    
    This is the main interface function for Module 4.
    
    Steps:
        1. Normalize live features to angles [0, π]
        2. Compress to 6 angles for 3 qubits
        3. Build Swap Test circuit
        4. Run simulation (1024 shots)
        5. Calculate and return fidelity
    
    Args:
        live_features: 31-element list of biometric features
        
    Returns:
        Dictionary with:
            - fidelity: Quantum similarity score (0.0 to 1.0)
            - p_zero: Probability of ancilla |0⟩
            - counts: Raw measurement counts
            - status: 'success' or 'error'
    """
    global master_template, template_angles, quantum_simulator
    
    try:
        # Check if quantum core is initialized
        if master_template is None or quantum_simulator is None:
            return {
                'status': 'error',
                'message': 'Quantum core not initialized',
                'fidelity': 0.0
            }
        
        # Step 1: Normalize live features to angles
        live_angles = normalize_to_angles(live_features)
        
        # Step 2: Compress to 6 angles
        template_compressed = compress_features_to_angles(template_angles)
        live_compressed = compress_features_to_angles(live_angles)
        
        # Step 3: Build Swap Test circuit
        qc = build_swap_test_circuit(template_compressed, live_compressed)
        
        # Step 4: Transpile and run simulation
        transpiled_qc = transpile(qc, quantum_simulator)
        job = quantum_simulator.run(transpiled_qc, shots=1024)
        result = job.result()
        counts = result.get_counts()
        
        # Step 5: Calculate fidelity
        fidelity = calculate_fidelity(counts, shots=1024)
        p_zero = counts.get('0', 0) / 1024
        
        return {
            'status': 'success',
            'fidelity': round(fidelity, 4),
            'p_zero': round(p_zero, 4),
            'counts': counts,
            'circuit_depth': qc.depth(),
            'num_qubits': qc.num_qubits
        }
        
    except Exception as e:
        print(f"[QUANTUM ERROR] Score calculation failed: {str(e)}")
        return {
            'status': 'error',
            'message': str(e),
            'fidelity': 0.0
        }


# ============================================================
# MODULE 5: ADAPTIVE FUSION & DECISION ENGINE
# ============================================================
"""
Hybrid Trust Score Calculation with Adaptive Weighting:
    - Combines Classical ML (IsolationForest) and Quantum (Swap Test) scores
    - Security override for obvious impostors (ML < 0.4)
    - Dynamic α/β weights based on score comparison
    - Three-tier status classification

Authentication Thresholds:
    - >= 0.85: GENUINE USER (full access)
    - 0.65-0.85: SUSPICIOUS (identity unconfirmed)  
    - < 0.65: ACCESS DENIED (impostor detected)
"""

AUTH_LOG_FILE = 'auth_logs.csv'
AUTH_LOG_HEADERS = [
    'timestamp', 'session_id', 'ml_score', 'quantum_fidelity',
    'alpha', 'beta', 'hybrid_score', 'status', 'security_override'
]

# ============================================================
# STEP-UP AUTHENTICATION CONFIGURATION
# ============================================================
# In-memory store for pending step-up authentication attempts
# Maps session_id -> {features, timestamp, ml_score, quantum_fidelity}
pending_step_up = {}

# Security Question Configuration (hardcoded for prototype)
SECURITY_QUESTION = "What is your first pet's name?"
SECURITY_ANSWER = "rover"  # Case-insensitive comparison


def initialize_auth_log():
    """
    Initialize the authentication log CSV file with headers.
    """
    if not os.path.exists(AUTH_LOG_FILE):
        with open(AUTH_LOG_FILE, 'w', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(AUTH_LOG_HEADERS)
        print(f"[LOG] Created {AUTH_LOG_FILE} for authentication logging")


def log_authentication_attempt(session_id, ml_score, q_fidelity, alpha, beta, 
                                hybrid_score, status, security_override=False):
    """
    Log authentication attempt to auth_logs.csv for reporting.
    
    Args:
        session_id: User session identifier
        ml_score: Classical ML trust score
        q_fidelity: Quantum fidelity score
        alpha: Quantum weight used
        beta: ML weight used
        hybrid_score: Final hybrid score
        status: Authentication status string
        security_override: True if security override was triggered
    """
    try:
        initialize_auth_log()
        
        timestamp = datetime.now().isoformat()
        row = [
            timestamp,
            session_id,
            round(ml_score, 4),
            round(q_fidelity, 4),
            round(alpha, 2),
            round(beta, 2),
            round(hybrid_score, 4),
            status,
            security_override
        ]
        
        with open(AUTH_LOG_FILE, 'a', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(row)
            
        print(f"[LOG] Authentication attempt logged: {status}")
        
    except Exception as e:
        print(f"[LOG ERROR] Failed to log attempt: {str(e)}")


def calculate_hybrid_score(ml_score, q_fidelity):
    """
    Calculate Hybrid Trust Score with Adaptive Weighting.
    
    This is the brain of Module 5 - the Adaptive Fusion Engine.
    
    Algorithm:
        1. SECURITY OVERRIDE: If ml_score < 0.4 → Obvious Impostor → Score = 0.0
        2. DYNAMIC WEIGHTING:
           - If Q_fidelity > ML_score: α=0.7 (trust quantum more)
           - If similar (within 0.15): α=0.5 (balanced)
           - Otherwise: α=0.3 (trust classical more)
        3. HYBRID SCORE = α * Q_fidelity + β * ML_score
    
    Args:
        ml_score: Classical ML trust score (0.0 to 1.0)
        q_fidelity: Quantum fidelity score (0.0 to 1.0)
        
    Returns:
        Dictionary with:
            - hybrid_score: Final combined score
            - alpha: Quantum weight used
            - beta: ML weight used
            - security_override: True if security override triggered
            - status: Authentication status string
            - status_code: 'genuine', 'suspicious', or 'denied'
    """
    
    # ====== SECURITY OVERRIDE CHECK ======
    # If ML score is below 0.4, this is an obvious impostor
    # Immediately set score to 0.0 regardless of quantum result
    if ml_score < 0.4:
        return {
            'hybrid_score': 0.0,
            'alpha': 0.0,
            'beta': 1.0,
            'security_override': True,
            'status': '🚨 ACCESS DENIED - Obvious Impostor Detected',
            'status_code': 'denied',
            'reason': 'Security override: ML anomaly score too high'
        }
    
    # ====== DYNAMIC WEIGHT CALCULATION ======
    # Determine α (quantum weight) and β (ML weight) based on score relationship
    
    score_diff = q_fidelity - ml_score
    
    if q_fidelity > ml_score and score_diff > 0.15:
        # Quantum is significantly more confident → Trust quantum more
        alpha = 0.7
        beta = 0.3
        weight_reason = "Quantum confidence higher"
    elif abs(score_diff) <= 0.15:
        # Scores are similar → Balanced weighting
        alpha = 0.5
        beta = 0.5
        weight_reason = "Balanced (scores similar)"
    else:
        # ML is more confident → Trust classical more
        alpha = 0.3
        beta = 0.7
        weight_reason = "Classical confidence higher"
    
    # ====== HYBRID SCORE CALCULATION ======
    # Weighted combination: hybrid = α * quantum + β * classical
    hybrid_score = alpha * q_fidelity + beta * ml_score
    
    # Ensure bounds
    hybrid_score = float(np.clip(hybrid_score, 0.0, 1.0))
    
    # ====== STATUS DETERMINATION ======
    # Three-tier classification based on hybrid score
    if hybrid_score >= 0.85:
        status = '✅ GENUINE USER - Full Access Granted'
        status_code = 'genuine'
    elif hybrid_score >= 0.65:
        status = '🔐 STEP-UP REQUIRED - Verify Identity'
        status_code = 'step_up_required'
    else:
        status = '❌ ACCESS DENIED - Impostor Detected'
        status_code = 'denied'
    
    return {
        'hybrid_score': round(hybrid_score, 4),
        'alpha': alpha,
        'beta': beta,
        'security_override': False,
        'status': status,
        'status_code': status_code,
        'weight_reason': weight_reason
    }


def get_status_thresholds():
    """
    Return the authentication status thresholds for UI display.
    """
    return {
        'genuine': {'min': 0.85, 'max': 1.0, 'label': 'Genuine User', 'color': '#10b981'},
        'step_up_required': {'min': 0.65, 'max': 0.85, 'label': 'Step-Up Required', 'color': '#f59e0b'},
        'denied': {'min': 0.0, 'max': 0.65, 'label': 'Access Denied', 'color': '#ef4444'}
    }


def initialize_csv():
    """
    Initialize the CSV file with headers if it doesn't exist or is empty.
    Returns True if file was created/initialized, False if it already existed.
    """
    file_exists = os.path.exists(DATA_FILE)
    file_empty = file_exists and os.path.getsize(DATA_FILE) == 0
    
    if not file_exists or file_empty:
        with open(DATA_FILE, 'w', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(ALL_HEADERS)
        print(f"[INFO] Created {DATA_FILE} with {len(ALL_HEADERS)} column headers")
        return True
    return False


def get_enrollment_count():
    """
    Count the number of enrolled samples (excluding header row).
    """
    if not os.path.exists(DATA_FILE):
        return 0
    
    with open(DATA_FILE, 'r', encoding='utf-8') as f:
        reader = csv.reader(f)
        rows = list(reader)
        # Subtract 1 for header row
        return max(0, len(rows) - 1)


def validate_features(features):
    """
    Validate that the feature vector contains exactly 31 numeric values.
    """
    if not isinstance(features, list):
        return False, "Features must be a list"
    
    if len(features) != 31:
        return False, f"Expected 31 features, got {len(features)}"
    
    for i, val in enumerate(features):
        if not isinstance(val, (int, float)):
            return False, f"Feature at index {i} is not a number: {val}"
    
    return True, "Valid"


@app.route('/api/enroll', methods=['POST', 'OPTIONS'])
def enroll():
    print("MODEL ID:", id(isolation_forest_model))
    """
    Enrollment endpoint to store keystroke biometric features.
    
    Expected JSON payload:
    {
        "features": [31 floating-point numbers],
        "sessionId": "optional-session-identifier"
    }
    
    Returns:
    {
        "status": "success" | "error",
        "count": <number of enrolled samples>,
        "message": "Description"
    }
    """
    # Handle preflight OPTIONS request
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200
    
    try:
        # Parse JSON data
        data = request.get_json()
        
        if not data:
            return jsonify({
                "status": "error",
                "message": "No JSON data received",
                "count": get_enrollment_count()
            }), 400
        
        # Extract features
        features = data.get('features') or data.get('flatVector')
        
        if not features:
            return jsonify({
                "status": "error",
                "message": "Missing 'features' or 'flatVector' in request body",
                "count": get_enrollment_count()
            }), 400
        
        # Validate features
        is_valid, validation_msg = validate_features(features)
        if not is_valid:
            return jsonify({
                "status": "error",
                "message": validation_msg,
                "count": get_enrollment_count()
            }), 400
        
        # Initialize CSV if needed
        initialize_csv()
        
        # Prepare row data
        timestamp = datetime.now().isoformat()
        session_id = data.get('sessionId', 'default')
        
        row_data = [timestamp, session_id] + [round(f, 6) for f in features]
        
        # Append to CSV
        with open(DATA_FILE, 'a', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(row_data)
        
        # Power-Up: Retrain models immediately with new data
        # This ensures smooth transition from Enrollment -> Auth mode
        train_isolation_forest()
        initialize_quantum_core()
        
        # Get updated count
        count = get_enrollment_count()
        
        print(f"[ENROLL] Sample #{count} saved. Models retrained.")
        print(f"         Features: {features[:5]}... (showing first 5 of 31)")
        
        return jsonify({
            "status": "success",
            "message": f"Sample #{count} enrolled & Models updated",
            "count": count,
            "timestamp": timestamp
        }), 200
        
    except Exception as e:
        print(f"[ERROR] Enrollment failed: {str(e)}")
        return jsonify({
            "status": "error",
            "message": f"Server error: {str(e)}",
            "count": get_enrollment_count()
        }), 500


@app.route('/api/status', methods=['GET'])
def status():
    """
    Get the current enrollment status and system info.
    """
    count = get_enrollment_count()
    file_exists = os.path.exists(DATA_FILE)
    
    return jsonify({
        "status": "online",
        "module": "Data Warehouse",
        "version": "1.0.0",
        "enrollment": {
            "count": count,
            "file": DATA_FILE,
            "fileExists": file_exists,
            "featureCount": 31,
            "headers": FEATURE_HEADERS
        }
    }), 200


@app.route('/api/clear', methods=['POST'])
def clear_data():
    """
    Clear all enrollment data (for testing purposes).
    Recreates the CSV with just headers.
    """
    try:
        with open(DATA_FILE, 'w', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(ALL_HEADERS)
        
        print("[INFO] Enrollment data cleared")
        
        return jsonify({
            "status": "success",
            "message": "All enrollment data cleared",
            "count": 0
        }), 200
        
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500


# ============================================================
# MODULE 3 + 4: HYBRID AUTHENTICATION ENDPOINT
# ============================================================
@app.route('/api/authenticate', methods=['POST', 'OPTIONS'])
def authenticate():
    """
    Hybrid Authentication - Classical ML + Quantum Fidelity.
    
    Uses both IsolationForest (anomaly detection) and Swap Test (quantum fidelity)
    to compute a combined authentication score.
    
    Expected JSON payload:
    {
        "features": [31 floating-point numbers],
        "sessionId": "optional-session-identifier"
    }
    
    Returns:
    {
        "status": "success" | "error",
        "classical": { trustScore, rawScore, prediction },
        "quantum": { fidelity, p_zero, counts },
        "combinedScore": weighted average of both scores,
        "authenticated": boolean
    }
    """
    global isolation_forest_model

    print("MODEL ID:", id(isolation_forest_model))

    
    # Handle preflight OPTIONS request
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200
    
    try:
        # Check if model is trained
        if isolation_forest_model is None:
            return jsonify({
                "status": "error",
                "message": "Model not trained. Please enroll samples first.",
                "trustScore": 0.0,
                "authenticated": False
            }), 503
        
        # Parse JSON data
        data = request.get_json()
        
        if not data:
            return jsonify({
                "status": "error",
                "message": "No JSON data received",
                "trustScore": 0.0,
                "authenticated": False
            }), 400
        
        # Extract features
        features = data.get('features') or data.get('flatVector')
        
        if not features:
            return jsonify({
                "status": "error",
                "message": "Missing 'features' or 'flatVector' in request body",
                "trustScore": 0.0,
                "authenticated": False
            }), 400
        
        # Validate features
        is_valid, validation_msg = validate_features(features)
        if not is_valid:
            return jsonify({
                "status": "error",
                "message": validation_msg,
                "trustScore": 0.0,
                "authenticated": False
            }), 400
        
        # Convert to numpy array for model prediction
        feature_array = np.array(features).reshape(1, -1)
        
        # Apply global scaling if scaler exists (Hybrid Reference mode)
        # This ensures consistent feature transformation between training and inference
        if global_scaler is not None:
            feature_array = global_scaler.transform(feature_array)
        
        # Get raw anomaly score using decision_function
        # Positive = more normal, Negative = more anomalous
        raw_score = isolation_forest_model.decision_function(feature_array)[0]
        
        # Get prediction: 1 = normal, -1 = anomaly
        prediction = isolation_forest_model.predict(feature_array)[0]
        
        # Calculate trust score using sigmoid function
        trust_score = calculate_trust_score(raw_score)
        
        # ====== MODULE 4: QUANTUM SCORING ======
        quantum_result = get_quantum_score(features)
        quantum_fidelity = quantum_result.get('fidelity', 0.0)
        
        # ====== MODULE 5: ADAPTIVE FUSION & DECISION ENGINE ======
        # Use intelligent adaptive weighting with security overrides
        hybrid_result = calculate_hybrid_score(trust_score, quantum_fidelity)
        
        hybrid_score = hybrid_result['hybrid_score']
        alpha = hybrid_result['alpha']
        beta = hybrid_result['beta']
        status = hybrid_result['status']
        status_code = hybrid_result['status_code']
        security_override = hybrid_result['security_override']
        
        # Determine authentication result based on status code
        authenticated = status_code == 'genuine'
        
        session_id = data.get('sessionId', 'unknown')
        
        # ====== STORE STEP-UP DATA IF REQUIRED ======
        # If step-up authentication is required, store the features for later use
        if status_code == 'step_up_required':
            pending_step_up[session_id] = {
                'features': features,
                'timestamp': datetime.now().isoformat(),
                'ml_score': trust_score,
                'quantum_fidelity': quantum_fidelity,
                'hybrid_score': hybrid_score
            }
            print(f"[STEP-UP] Stored features for session {session_id[:20]}... awaiting security verification")
        
        # ====== LOG AUTHENTICATION ATTEMPT ======
        log_authentication_attempt(
            session_id=session_id,
            ml_score=trust_score,
            q_fidelity=quantum_fidelity,
            alpha=alpha,
            beta=beta,
            hybrid_score=hybrid_score,
            status=status_code,
            security_override=security_override
        )
        
        # Console logging
        print(f"\n[AUTH] ═══════════════════════════════════════")
        print(f"[AUTH] Session: {session_id[:30]}...")
        print(f"[AUTH] ───────────────────────────────────────")
        print(f"[AUTH]   Classical ML Score: {trust_score:.4f}")
        print(f"[AUTH]   Quantum Fidelity:   {quantum_fidelity:.4f}")
        print(f"[AUTH] ───────────────────────────────────────")
        print(f"[AUTH]   Weights: α={alpha:.1f} (Q) | β={beta:.1f} (ML)")
        if security_override:
            print(f"[AUTH]   ⚠️  SECURITY OVERRIDE TRIGGERED")
        print(f"[AUTH]   Hybrid Score: {hybrid_score:.4f}")
        print(f"[AUTH] ───────────────────────────────────────")
        print(f"[AUTH]   {status}")
        print(f"[AUTH] ═══════════════════════════════════════\n")
        
        return jsonify({
            "status": "success",
            "classical": {
                "trustScore": round(trust_score, 4),
                "rawScore": round(float(raw_score), 4),
                "prediction": int(prediction),
                "predictionLabel": "normal" if prediction == 1 else "anomaly"
            },
            "quantum": {
                "fidelity": quantum_result.get('fidelity', 0.0),
                "p_zero": quantum_result.get('p_zero', 0.0),
                "counts": quantum_result.get('counts', {}),
                "circuitDepth": quantum_result.get('circuit_depth', 0),
                "numQubits": quantum_result.get('num_qubits', 7)
            },
            "fusion": {
                "hybridScore": hybrid_score,
                "alpha": alpha,
                "beta": beta,
                "weightReason": hybrid_result.get('weight_reason', ''),
                "securityOverride": security_override
            },
            "decision": {
                "status": status,
                "statusCode": status_code,
                "authenticated": authenticated,
                "thresholds": get_status_thresholds()
            },
            "stepUp": {
                "required": status_code == 'step_up_required',
                "question": SECURITY_QUESTION if status_code == 'step_up_required' else None
            },
            "sessionId": session_id
        }), 200
        
    except Exception as e:
        print(f"[AUTH ERROR] Authentication failed: {str(e)}")
        return jsonify({
            "status": "error",
            "message": f"Authentication error: {str(e)}",
            "decision": {
                "status": "❌ ERROR - Authentication Failed",
                "statusCode": "error",
                "authenticated": False
            }
        }), 500


# ============================================================
# STEP-UP AUTHENTICATION - SECURITY QUESTION VERIFICATION
# ============================================================
@app.route('/api/verify-security', methods=['POST', 'OPTIONS'])
def verify_security():
    """
    Verify security question answer for Step-Up Authentication.
    
    If correct, enrolls the "suspicious" keystroke data to help
    the model learn the user's typing variations (tired, stressed, etc.)
    
    Expected JSON payload:
    {
        "sessionId": "session-identifier",
        "answer": "user's answer to security question"
    }
    """
    global pending_step_up
    
    # Handle preflight OPTIONS request
    if request.method == 'OPTIONS':
        return jsonify({"status": "ok"}), 200
    
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                "status": "error",
                "message": "No JSON data received"
            }), 400
        
        session_id = data.get('sessionId')
        answer = data.get('answer', '').strip().lower()
        
        if not session_id:
            return jsonify({
                "status": "error",
                "message": "Missing sessionId"
            }), 400
        
        # Check if we have pending step-up data for this session
        if session_id not in pending_step_up:
            return jsonify({
                "status": "error",
                "message": "No pending step-up authentication for this session",
                "authenticated": False
            }), 404
        
        # Verify the security answer (case-insensitive)
        if answer != SECURITY_ANSWER.lower():
            print(f"[STEP-UP] ❌ Incorrect answer for session {session_id[:20]}...")
            # Remove pending data after failed attempt
            del pending_step_up[session_id]
            return jsonify({
                "status": "error",
                "message": "Incorrect answer. Access denied.",
                "authenticated": False,
                "decision": {
                    "status": "❌ ACCESS DENIED - Security Question Failed",
                    "statusCode": "denied"
                }
            }), 401
        
        # ====== CORRECT ANSWER - ENROLL AND RETRAIN ======
        print(f"[STEP-UP] ✅ Correct answer for session {session_id[:20]}...")
        
        # Get the stored features
        step_up_data = pending_step_up[session_id]
        features = step_up_data['features']
        
        # Initialize CSV if needed
        initialize_csv()
        
        # Enroll the "suspicious" keystroke data to help model learn variations
        timestamp = datetime.now().isoformat()
        row_data = [timestamp, f"{session_id}_stepup"] + [round(f, 6) for f in features]
        
        with open(DATA_FILE, 'a', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow(row_data)
        
        print(f"[STEP-UP] 📝 Enrolled step-up keystroke data for adaptive learning")
        
        # Retrain models with the new data
        train_isolation_forest()
        initialize_quantum_core()
        
        print(f"[STEP-UP] 🔄 Models retrained with step-up data")
        
        # Remove from pending
        del pending_step_up[session_id]
        
        count = get_enrollment_count()
        
        return jsonify({
            "status": "success",
            "message": "Identity verified! Keystroke pattern enrolled for adaptive learning.",
            "authenticated": True,
            "enrollmentCount": count,
            "decision": {
                "status": "✅ VERIFIED - Step-Up Authentication Passed",
                "statusCode": "genuine"
            }
        }), 200
        
    except Exception as e:
        print(f"[STEP-UP ERROR] Verification failed: {str(e)}")
        return jsonify({
            "status": "error",
            "message": f"Verification error: {str(e)}",
            "authenticated": False
        }), 500


@app.route('/')
def home():
    """
    Root endpoint with API documentation.
    """
    ml_status = "trained" if isolation_forest_model is not None else "not trained"
    quantum_status = "initialized" if master_template is not None else "not initialized"
    
    return jsonify({
        "name": "Quantum Biometric System",
        "version": "4.0.0",
        "modules": {
            "module2": "Data Warehouse - Keystroke Storage",
            "module3": "Classical ML Layer - IsolationForest",
            "module4": "Quantum Core - Swap Test Fidelity",
            "module5": "Adaptive Fusion & Decision Engine"
        },
        "endpoints": {
            "POST /api/enroll": "Submit 31-feature keystroke vector for enrollment",
            "POST /api/authenticate": "Hybrid authentication with adaptive fusion",
            "GET /api/status": "Get enrollment count and system status",
            "POST /api/clear": "Clear all enrollment data (testing)"
        },
        "classicalML": {
            "type": "IsolationForest",
            "status": ml_status,
            "config": {
                "n_estimators": 100,
                "contamination": 0.01
            }
        },
        "quantumCore": {
            "type": "Swap Test (Qiskit)",
            "status": quantum_status,
            "config": {
                "qubits": 7,
                "shots": 1024,
                "simulator": "AerSimulator"
            }
        },
        "fusionEngine": {
            "type": "Adaptive Weighted Fusion",
            "securityOverride": "ML < 0.4 triggers immediate denial",
            "thresholds": get_status_thresholds(),
            "logFile": AUTH_LOG_FILE
        },
        "featureStructure": {
            "holdTimes": "11 values (H1-H10 for characters, H11 for Enter)",
            "udLatencies": "10 values (Up-Down latencies)",
            "ddLatencies": "10 values (Down-Down latencies)",
            "total": 31
        }
    })


if __name__ == '__main__':
    # Initialize CSV on startup
    initialize_csv()
    
    # Initialize auth log (Module 5)
    initialize_auth_log()
    
    print("\n" + "=" * 60)
    print("  QUANTUM BIOMETRIC SYSTEM v4.0")
    print("  ─────────────────────────────────────────────────────")
    print("  MODULE 2: Data Warehouse")
    print("  MODULE 3: Classical ML Layer (IsolationForest)")
    print("  MODULE 4: Quantum Core (Swap Test Fidelity)")
    print("  MODULE 5: Adaptive Fusion & Decision Engine")
    print("=" * 60)
    
    # Train the IsolationForest model (Module 3)
    train_isolation_forest()
    
    # Initialize Quantum Core (Module 4)
    initialize_quantum_core()
    
    print("=" * 60)
    print(f"  Storage File: {DATA_FILE}")
    print(f"  Auth Log: {AUTH_LOG_FILE}")
    print(f"  Enrolled Samples: {get_enrollment_count()}")
    print(f"  Feature Columns: {len(FEATURE_HEADERS)}")
    print("  ─────────────────────────────────────────────────────")
    print(f"  Classical ML: {'✓ READY' if isolation_forest_model else '✗ NOT TRAINED'}")
    print(f"  Quantum Core: {'✓ READY' if master_template is not None else '✗ NOT INITIALIZED'}")
    print(f"  Fusion Engine: ✓ READY")
    print("  ─────────────────────────────────────────────────────")
    print("  Thresholds:")
    print("    ≥ 0.85: GENUINE USER")
    print("    ≥ 0.65: SUSPICIOUS")
    print("    < 0.65: ACCESS DENIED")
    print("=" * 60)
    print("  Endpoints:")
    print("    POST /api/enroll       - Enroll keystroke sample")
    print("    POST /api/authenticate - Hybrid authentication")
    print("    GET  /api/status       - Get system status")
    print("    POST /api/clear        - Clear enrollment data")
    print("=" * 60 + "\n")
    
    # Run Flask development server
    app.run(host='0.0.0.0', port=5000, debug=True)