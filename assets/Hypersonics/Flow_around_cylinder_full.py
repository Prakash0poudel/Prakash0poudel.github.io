import numpy as np
import matplotlib.pyplot as plt
from scipy.optimize import fsolve

# Freestream Conditions
M = float(input("Enter free stream Mach number: "))
gamma = 1.4

# Coordinate System: theta = 0 is the stagnation point (leading edge)
# Sweeping from -90 degrees (bottom) to +90 degrees (top)
theta_geom = np.linspace(-np.pi/2, np.pi/2, 200)

# --- 1. Newtonian Method ---
# The surface inclination angle delta relative to the freestream is (pi/2 - |theta|)
# Therefore, Cp = 2 * sin(delta)^2 = 2 * cos(theta)^2
Cp_newtonian = 2 * np.cos(theta_geom)**2

# --- 2. Shock-Expansion Method (Blunt Body Approximation) ---
# Normal shock pressure recovery at the stagnation point
P2_P1_normal = 1 + (2*gamma / (gamma+1)) * (M**2 - 1)
Cp_normal = (2 / (gamma * M**2)) * (P2_P1_normal - 1)

# Find Maximum Deflection Angle (Detachment Angle)
betas = np.linspace(np.arcsin(1/M), np.pi/2, 1000)
thetas = np.arctan(2 * (1/np.tan(betas)) * ((M**2 * np.sin(betas)**2 - 1) / (M**2 * (gamma + np.cos(2*betas)) + 2)))
theta_max = np.max(thetas)
beta_max = betas[np.argmax(thetas)]

# Mach number after oblique shock at theta_max
Mn1 = M * np.sin(beta_max)
Mn2 = np.sqrt((1 + ((gamma-1)/2) * Mn1**2) / (gamma * Mn1**2 - (gamma-1)/2))
M2 = Mn2 / np.sin(beta_max - theta_max)

# Prandtl-Meyer Function
def PM_func(Mach):
    return np.sqrt((gamma+1)/(gamma-1)) * np.arctan(np.sqrt((gamma-1)*(Mach**2-1)/(gamma+1))) - np.arctan(np.sqrt(Mach**2-1))

nu_initial = PM_func(M2)

Cp_se = np.zeros_like(theta_geom)

for i, th in enumerate(theta_geom):
    # Due to symmetry, we use the absolute angle from the stagnation point
    abs_theta = np.abs(th) 
    surface_inclination = np.pi/2 - abs_theta
    
    if surface_inclination >= theta_max:
        # Detached shock region -> Assume normal shock pressure
        Cp_se[i] = Cp_normal
    else:
        # Expansion region
        delta_theta = theta_max - surface_inclination
        nu_new = nu_initial + delta_theta
        
        # Solve for new Mach number using PM function
        M_new = fsolve(lambda m: PM_func(m) - nu_new, M2 + 0.5)[0]
        
        # Isentropic pressure ratio calculation
        P_ratio = ((1 + 0.2 * M2**2) / (1 + 0.2 * M_new**2))**3.5
        P_final_to_P1 = P_ratio * (1 + (2*gamma/(gamma+1))*((M*np.sin(beta_max))**2 - 1))
        Cp_se[i] = (2 / (gamma * M**2)) * (P_final_to_P1 - 1)

# --- Plotting ---
plt.figure(figsize=(10, 6))

# Plotting against angle in degrees from the leading edge
plt.plot(np.degrees(theta_geom), Cp_newtonian, 'r-', linewidth=2, label='Newtonian Method')
plt.plot(np.degrees(theta_geom), Cp_se, 'g--', linewidth=2, label='Shock Expansion Method')

plt.title(f'Pressure Distribution Over Cylinder Front Face (Mach {M})', fontsize=14)
plt.xlabel('$\\theta$ (Degrees from Stagnation Point)', fontsize=12)
plt.ylabel('Coefficient of Pressure ($C_p$)', fontsize=12)
plt.axvline(0, color='black', linestyle=':', alpha=0.5, label='Stagnation Point')
plt.grid(True, linestyle='--', alpha=0.7)
plt.legend()

# Set symmetric X-axis limits
plt.xlim(-90, 90)
plt.savefig('Flow_around_cylinder_full.png', dpi=300)
plt.show()