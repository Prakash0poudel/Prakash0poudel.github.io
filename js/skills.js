document.addEventListener('DOMContentLoaded', () => {
  const SKILLS = [
    { key: 'ros', category: 'Robotics & Autonomy', name: 'ROS', line: 'Multi-node robotics pipelines',
      desc: "On our thesis aircraft, ROS passed camera and inertial measurements to the estimator and position commands to the controller." },
    { key: 'gazebo', category: 'Robotics & Autonomy', name: 'Gazebo', line: 'UAV simulation before hardware',
      desc: "We checked the navigation software in Gazebo before physical flight tests." },
    { key: 'px4', category: 'Robotics & Autonomy', name: 'PX4 Autopilot', line: 'Firmware config & tuning',
      desc: "I used PX4 to configure the quadcopter’s flight controller and work with offboard position commands." },
    { key: 'qgc', category: 'Robotics & Autonomy', name: 'QGroundControl', line: 'Mission planning & telemetry',
      desc: "Our group used QGroundControl to plan the waypoint mission and review recorded telemetry." },

    { key: 'vo', category: 'Computer Vision', name: 'Visual Odometry', line: 'GPS-denied navigation',
      desc: "I compared camera-based estimates of motion with KITTI reference trajectories at IIT Kanpur." },
    { key: 'features', category: 'Computer Vision', name: 'Feature Detection & Matching', line: 'ORB, SIFT, AKAZE',
      desc: "I tested ORB, SIFT and AKAZE with three matching strategies and measured translation and rotation errors." },

    { key: 'python', category: 'Programming', name: 'Python', line: 'Automation, data, optimization',
      desc: "Our airfoil project used Python to generate candidate shapes and evaluate them with XFOIL." },
    { key: 'matlab', category: 'Programming', name: 'MATLAB', line: 'Aero calculations & control',
      desc: "I use MATLAB for aerodynamic calculations and for checking flight simulation results against analytical estimates." },

    { key: 'openfoam', category: 'CFD & Simulation', name: 'OpenFOAM', line: 'Fluid-driven 6DoF simulation',
      desc: "At IIT Bombay I used OpenFOAM to calculate rotor motion under aerodynamic loading and checked how the result changed with mesh refinement." },
    { key: 'ansys', category: 'CFD & Simulation', name: 'ANSYS', line: 'Structural & aero analysis',
      desc: "I use ANSYS for structural and aerodynamic analysis." },
    { key: 'openvsp', category: 'CFD & Simulation', name: 'OpenVSP', line: 'Conceptual geometry generation',
      desc: "I use OpenVSP to compare aircraft geometries early in a design." },
    { key: 'xplane', category: 'CFD & Simulation', name: 'X-Plane', line: 'Flight dynamics validation',
      desc: "I used X-Plane to examine the flight dynamics of the Indrajal firefighting aircraft concept." },

    { key: 'xfoil', category: 'Aero & Design Tools', name: 'XFOIL', line: 'Airfoil performance analysis',
      desc: "In our airfoil study, XFOIL supplied performance estimates for each generation of profiles." },
    { key: 'xflr5', category: 'Aero & Design Tools', name: 'XFLR5', line: 'Stability & performance',
      desc: "Our group examined lift, drag and stability for the Grumman F3F model in XFLR5." },
    { key: 'catia', category: 'Aero & Design Tools', name: 'CATIA', line: '3D modeling',
      desc: "We modeled the Grumman F3F in CATIA V5 and exported DXF outlines for cutting the wooden parts." },
    { key: 'solidworks', category: 'Aero & Design Tools', name: 'SolidWorks', line: '3D design & modeling',
      desc: "I use SolidWorks to model UAV airframes and check how parts fit together." },

    { key: 'pixhawk', category: 'Hardware & Systems', name: 'Pixhawk 4', line: 'Flight controller integration',
      desc: "Our thesis aircraft used the inertial sensor on a Pixhawk 4. We also used this controller in the waypoint lab project." },
    { key: 'sensors', category: 'Hardware & Systems', name: 'IMU & Camera Integration', line: 'Calibration & extrinsics',
      desc: "I used Kalibr to estimate the alignment between the cameras and the inertial sensor." },
    { key: 'assembly', category: 'Hardware & Systems', name: 'UAV Assembly & Flight Testing', line: 'Build, test, fly, repeat',
      desc: "I worked on quadcopter assembly and preflight checks. Our thesis evaluation included two indoor and three outdoor flight recordings." },
  ];


  const deck = document.getElementById('skillsContainer');
  const vectorLogos = new Set(['gazebo', 'px4', 'solidworks']);
  const practiceLabels = {
    vo: 'Computer vision',
    features: 'Computer vision',
    sensors: 'Sensor integration',
    assembly: 'Flight testing',
  };
  for (const skill of SKILLS) {
    const card = document.createElement('details');
    const extension = vectorLogos.has(skill.key) ? 'svg' : 'webp';
    const picture = practiceLabels[skill.key]
      ? `<small class="practice-label">${practiceLabels[skill.key]}</small>`
      : `<img class="logo-${skill.key}" src="assets/skills/${skill.key}.${extension}" width="110" height="54" loading="lazy" decoding="async" alt="">`;
    card.innerHTML = `<summary>${picture}<strong>${skill.name}</strong></summary><p>${skill.desc}</p>`;
    deck.append(card);
  }
});
