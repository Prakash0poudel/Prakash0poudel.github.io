#!/usr/bin/env python3
import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import fsolve
import os

# Governing Equations for Oblique Shocks

def calc_theta(M, beta, gamma=1.4):
    """Calculates deflection angle (theta) given Mach and Shock angle (beta)"""
    num = (M**2 * np.sin(beta)**2 - 1)
    den = (M**2 * (gamma + np.cos(2*beta)) + 2)
    tan_theta = 2 * (1 / np.tan(beta)) * (num / den)
    return np.arctan(tan_theta)

def calc_pressure_ratio(M, beta, gamma=1.4):
    """Calculates static pressure ratio across the shock"""
    return 1 + (2*gamma / (gamma+1)) * (M**2 * np.sin(beta)**2 - 1)

def calc_post_shock_mach(M, beta, theta, gamma=1.4):
    """Calculates the Mach number after the oblique shock"""
    Mn1 = M * np.sin(beta)
    Mn2 = np.sqrt((1 + ((gamma-1)/2) * Mn1**2) / (gamma * Mn1**2 - (gamma-1)/2))
    return Mn2 / np.sin(beta - theta)

def theta_beta_mach_eq(beta, M, target_theta, gamma=1.4):
    """Root finding equation for beta given theta"""
    return calc_theta(M, beta, gamma) - target_theta

# Shock Polar Generator 

def generate_polar(M, initial_theta=0, initial_pr=1.0, gamma=1.4, points=500):
    """Generates the coordinates for a shock polar."""
    mu = np.arcsin(1.0 / M) 
    betas = np.linspace(mu, np.pi/2, points)
    
    thetas = np.zeros(points)
    prs = np.zeros(points)
    
    for i, b in enumerate(betas):
        thetas[i] = calc_theta(M, b, gamma)
        prs[i] = initial_pr * calc_pressure_ratio(M, b, gamma)
        
    return betas, thetas, prs

# Main Interaction Solver 

def plot_shock_interaction(M1, theta_up_deg, theta_low_deg, gamma=1.4):
    theta_up = np.radians(theta_up_deg)
    theta_low = np.radians(theta_low_deg)
    
    plt.figure(figsize=(10, 7))
    
    # Primary Polar (Freestream)
    betas1, thetas1, prs1 = generate_polar(M1)
    
    # Plot primary polar 
    plt.plot(np.degrees(thetas1), prs1, 'k-', linewidth=2, label='Primary Polar')
    plt.plot(-np.degrees(thetas1), prs1, 'k-', linewidth=2)
    
    # Solve State 2 (Upper Wedge)
    beta2_guess = np.arcsin(1.0/M1) + np.radians(2)
    beta2_sol = fsolve(theta_beta_mach_eq, beta2_guess, args=(M1, theta_up))[0]
    P2_ratio = calc_pressure_ratio(M1, beta2_sol)
    M2 = calc_post_shock_mach(M1, beta2_sol, theta_up)
    
    # Plot State 2
    plt.plot(-theta_up_deg, P2_ratio, 'bo', markersize=8, label='Upper Wedge')
    
    # Solve State 3 (Lower Wedge)
    beta3_guess = np.arcsin(1.0/M1) + np.radians(2)
    beta3_sol = fsolve(theta_beta_mach_eq, beta3_guess, args=(M1, theta_low))[0]
    P3_ratio = calc_pressure_ratio(M1, beta3_sol)
    M3 = calc_post_shock_mach(M1, beta3_sol, theta_low)
    
    # Plot State 3
    plt.plot(theta_low_deg, P3_ratio, 'ro', markersize=8, label='Lower Wedge')
    
    # Generate Secondary Polars
    _, thetas2_rel, prs2 = generate_polar(M2, initial_pr=P2_ratio)
    _, thetas3_rel, prs3 = generate_polar(M3, initial_pr=P3_ratio)
    
    # State 2
    plt.plot(np.degrees(-theta_up + thetas2_rel), prs2, 'b--')
    plt.plot(np.degrees(-theta_up - thetas2_rel), prs2, 'b--')

    # State 3 
    plt.plot(np.degrees(theta_low + thetas3_rel), prs3, 'r--')
    plt.plot(np.degrees(theta_low - thetas3_rel), prs3, 'r--')
    
    # Final Plot
    plt.title(f'Shock Polar Interaction (M = {M1})', fontsize=14)
    plt.xlabel('Flow Deflection Angle $\\theta$ (degrees)', fontsize=12)
    plt.ylabel('Static Pressure Ratio $P / P_\\infty$', fontsize=12)
    plt.grid(True, linestyle=':', alpha=0.7)
    plt.axvline(0, color='gray', linewidth=1)
    plt.xlim(-80, 80)
    plt.ylim(1, max(np.max(prs2), np.max(prs3)) * 1.1)
    plt.legend()
    
    # Save figure to script directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    save_path = os.path.join(script_dir, 'shock_polar_interaction.png')
    plt.savefig(save_path, dpi=300)
    print(f"Figure saved to: {save_path}")
    plt.show()

# User Input 
M1 = float(input("Enter Freestream Mach number (M1): "))
theta_up_deg = float(input("Enter Upper wedge deflection angle in degrees: "))
theta_low_deg = float(input("Enter Lower wedge deflection angle in degrees: "))

plot_shock_interaction(M1=M1, theta_up_deg=theta_up_deg, theta_low_deg=theta_low_deg)