import { db } from '../index';
import { cisControls, cisSafeguards } from '../schema';
import { sql } from 'drizzle-orm';

interface ControlData {
  controlNumber: number;
  title: string;
  description: string;
  why: string;
}

interface SafeguardData {
  safeguardNumber: string;
  title: string;
  description: string;
  assetType: string;
  securityFunction: string;
  ig1: boolean;
  ig2: boolean;
  ig3: boolean;
}

const controls: ControlData[] = [
  { controlNumber: 1, title: 'Inventory and Control of Enterprise Assets', description: 'Actively manage (inventory, track, and correct) all enterprise assets (end-user devices, including portable and mobile; network devices; non-computing/Internet of Things (IoT) devices; and servers) connected to the infrastructure, physically, virtually, remotely, and those within cloud environments, to accurately know the totality of assets that need to be monitored and protected within the enterprise.', why: 'Enterprises cannot defend what they do not know they have. Managed control of all enterprise assets also plays a critical role in security monitoring, incident response, system backup, and recovery.' },
  { controlNumber: 2, title: 'Inventory and Control of Software Assets', description: 'Actively manage (inventory, track, and correct) all software (operating systems and applications) on the network so that only authorized software is installed and can execute, and that unauthorized and unmanaged software is found and prevented from installation or execution.', why: 'A complete software inventory is a critical foundation for preventing attacks. Attackers continuously scan target enterprises looking for vulnerable versions of software that can be remotely exploited.' },
  { controlNumber: 3, title: 'Data Protection', description: 'Develop processes and technical controls to identify, classify, securely handle, retain, and dispose of data.', why: 'Data is no longer only contained within an enterprise\'s border; it is in the cloud, on portable end-user devices, and is often shared with partners or online services.' },
  { controlNumber: 4, title: 'Secure Configuration of Enterprise Assets and Software', description: 'Establish and maintain the secure configuration of enterprise assets (end-user devices, including portable and mobile; network devices; non-computing/IoT devices; and servers) and software (operating systems and applications).', why: 'Default configurations for enterprise assets and software are normally geared toward ease-of-deployment and ease-of-use rather than strong security.' },
  { controlNumber: 5, title: 'Account Management', description: 'Use processes and tools to assign and manage authorization to credentials for user accounts, including administrator accounts, as well as service accounts, to enterprise assets and software.', why: 'It is easier for an external or internal threat actor to gain unauthorized access to enterprise assets or data through using valid user credentials than through "hacking" the environment.' },
  { controlNumber: 6, title: 'Access Control Management', description: 'Use processes and tools to create, assign, manage, and revoke access credentials and privileges for user, administrator, and service accounts for enterprise assets and software.', why: 'Where CIS Control 5 deals specifically with account management, CIS Control 6 focuses on managing what access these accounts have.' },
  { controlNumber: 7, title: 'Continuous Vulnerability Management', description: 'Develop a plan to continuously assess and track vulnerabilities on all enterprise assets within the enterprise\'s infrastructure, in order to remediate, and minimize, the window of opportunity for attackers.', why: 'Cyber defenders are constantly being challenged by attackers who are looking for vulnerabilities within their infrastructure to exploit and gain access.' },
  { controlNumber: 8, title: 'Audit Log Management', description: 'Collect, alert, review, and retain audit logs of events that could help detect, understand, or recover from an attack.', why: 'Log collection and analysis is critical for an enterprise\'s ability to detect malicious activity quickly.' },
  { controlNumber: 9, title: 'Email and Web Browser Protections', description: 'Improve protections and detections of threats from email and web vectors, as these are opportunities for attackers to manipulate human behavior through direct engagement.', why: 'Web browsers and email clients are very common points of entry for attackers because of their direct interaction with users inside an enterprise.' },
  { controlNumber: 10, title: 'Malware Defenses', description: 'Prevent or control the installation, spread, and execution of malicious applications, code, or scripts on enterprise assets.', why: 'Malicious software (sometimes categorized as viruses, worms, Trojans, ransomware, etc.) is an ever-evolving threat to enterprises.' },
  { controlNumber: 11, title: 'Data Recovery', description: 'Establish and maintain data recovery practices sufficient to restore in-scope enterprise assets to a pre-incident and trusted state.', why: 'In the cybersecurity triad—Loss of Confidentiality, Integrity, or Availability (CIA)—the loss of availability is often overlooked but can be just as damaging.' },
  { controlNumber: 12, title: 'Network Infrastructure Management', description: 'Establish and maintain the secure configuration and management of network devices such as firewalls, routers, and switches.', why: 'Secure network infrastructure is an essential defense against attacks. This includes an appropriate security architecture, addressing vulnerabilities, and ensuring proper configuration.' },
  { controlNumber: 13, title: 'Network Monitoring and Defense', description: 'Operate processes and tooling to establish and maintain comprehensive network monitoring and defense against security threats across the enterprise\'s network infrastructure and user base.', why: 'We cannot rely on network defenses to be perfect. Adversaries continue to evolve and mature as they share or sell tools and techniques.' },
  { controlNumber: 14, title: 'Security Awareness and Skills Training', description: 'Establish and maintain a security awareness program to influence behavior among the workforce to be security conscious and properly skilled to reduce cybersecurity risks to the enterprise.', why: 'The actions of people play a critical part in the success or failure of an enterprise\'s security program.' },
  { controlNumber: 15, title: 'Service Provider Management', description: 'Develop a process to evaluate service providers who hold sensitive data, or are responsible for an enterprise\'s critical IT platforms or processes, to ensure these providers are protecting those platforms and data appropriately.', why: 'In our modern, connected world, enterprises rely on vendors and partners to help manage their data or rely on third-party infrastructure for core applications or functions.' },
  { controlNumber: 16, title: 'Application Software Security', description: 'Manage the security life cycle of in-house developed, hosted, or acquired software to prevent, detect, and remediate security weaknesses before they can impact the enterprise.', why: 'Attacks often take advantage of vulnerabilities found in web-based and other application software.' },
  { controlNumber: 17, title: 'Incident Response Management', description: 'Establish a program to develop and maintain an incident response capability (e.g., policies, plans, procedures, defined roles, training, and communications) to prepare, detect, and quickly respond to an attack.', why: 'A comprehensive cybersecurity program includes protections, detections, response, and recovery capabilities.' },
  { controlNumber: 18, title: 'Penetration Testing', description: 'Test the effectiveness and resiliency of enterprise assets through identifying and exploiting weaknesses in controls (people, processes, and technology), and simulating the objectives and actions of an attacker.', why: 'A successful defensive posture requires a comprehensive program of effective policies and governance, strong technical defenses, combined with appropriate action from people.' },
];

interface ControlSafeguards {
  controlNumber: number;
  assetType: string;
  securityFunction: string;
  safeguards: Array<{ num: string; title: string; ig: 1 | 2 | 3 }>;
}

const controlSafeguards: ControlSafeguards[] = [
  {
    controlNumber: 1, assetType: 'Devices', securityFunction: 'Identify',
    safeguards: [
      { num: '1.1', title: 'Establish and Maintain Detailed Enterprise Asset Inventory', ig: 1 },
      { num: '1.2', title: 'Address Unauthorized Assets', ig: 1 },
      { num: '1.3', title: 'Utilize an Active Discovery Tool', ig: 2 },
      { num: '1.4', title: 'Use Dynamic Host Configuration Protocol (DHCP) Logging to Update Enterprise Asset Inventory', ig: 2 },
      { num: '1.5', title: 'Use a Passive Asset Discovery Tool', ig: 3 },
    ],
  },
  {
    controlNumber: 2, assetType: 'Software', securityFunction: 'Identify',
    safeguards: [
      { num: '2.1', title: 'Establish and Maintain a Software Inventory', ig: 1 },
      { num: '2.2', title: 'Ensure Authorized Software is Currently Supported', ig: 1 },
      { num: '2.3', title: 'Address Unauthorized Software', ig: 1 },
      { num: '2.4', title: 'Utilize Automated Software Inventory Tools', ig: 2 },
      { num: '2.5', title: 'Allowlist Authorized Software', ig: 2 },
      { num: '2.6', title: 'Allowlist Authorized Libraries', ig: 2 },
      { num: '2.7', title: 'Allowlist Authorized Scripts', ig: 3 },
    ],
  },
  {
    controlNumber: 3, assetType: 'Data', securityFunction: 'Protect',
    safeguards: [
      { num: '3.1', title: 'Establish and Maintain a Data Management Process', ig: 1 },
      { num: '3.2', title: 'Establish and Maintain a Data Inventory', ig: 1 },
      { num: '3.3', title: 'Configure Data Access Control Lists', ig: 1 },
      { num: '3.4', title: 'Enforce Data Retention', ig: 1 },
      { num: '3.5', title: 'Securely Dispose of Data', ig: 1 },
      { num: '3.6', title: 'Encrypt Data on End-User Devices', ig: 1 },
      { num: '3.7', title: 'Establish and Maintain a Data Classification Scheme', ig: 2 },
      { num: '3.8', title: 'Document Data Flows', ig: 2 },
      { num: '3.9', title: 'Encrypt Data on Removable Media', ig: 2 },
      { num: '3.10', title: 'Encrypt Sensitive Data in Transit', ig: 2 },
      { num: '3.11', title: 'Encrypt Sensitive Data at Rest', ig: 2 },
      { num: '3.12', title: 'Segment Data Processing and Storage Based on Sensitivity', ig: 2 },
      { num: '3.13', title: 'Deploy a Data Loss Prevention Solution', ig: 3 },
      { num: '3.14', title: 'Log Sensitive Data Access', ig: 3 },
    ],
  },
  {
    controlNumber: 4, assetType: 'Devices', securityFunction: 'Protect',
    safeguards: [
      { num: '4.1', title: 'Establish and Maintain a Secure Configuration Process', ig: 1 },
      { num: '4.2', title: 'Establish and Maintain a Secure Configuration Process for Network Infrastructure', ig: 1 },
      { num: '4.3', title: 'Configure Automatic Session Locking on Enterprise Assets', ig: 1 },
      { num: '4.4', title: 'Implement and Manage a Firewall on Servers', ig: 1 },
      { num: '4.5', title: 'Implement and Manage a Firewall on End-User Devices', ig: 1 },
      { num: '4.6', title: 'Securely Manage Enterprise Assets and Software', ig: 1 },
      { num: '4.7', title: 'Manage Default Accounts on Enterprise Assets and Software', ig: 1 },
      { num: '4.8', title: 'Uninstall or Disable Unnecessary Services on Enterprise Assets and Software', ig: 2 },
      { num: '4.9', title: 'Configure Trusted DNS Servers on Enterprise Assets', ig: 2 },
      { num: '4.10', title: 'Enforce Automatic Device Lockout on Portable End-User Devices', ig: 2 },
      { num: '4.11', title: 'Enforce Remote Wipe Capability on Portable End-User Devices', ig: 2 },
      { num: '4.12', title: 'Separate Enterprise Workspaces on Mobile End-User Devices', ig: 2 },
    ],
  },
  {
    controlNumber: 5, assetType: 'Users', securityFunction: 'Identify',
    safeguards: [
      { num: '5.1', title: 'Establish and Maintain an Inventory of Accounts', ig: 1 },
      { num: '5.2', title: 'Use Unique Passwords', ig: 1 },
      { num: '5.3', title: 'Disable Dormant Accounts', ig: 1 },
      { num: '5.4', title: 'Restrict Administrator Privileges to Dedicated Administrator Accounts', ig: 1 },
      { num: '5.5', title: 'Establish and Maintain an Inventory of Service Accounts', ig: 2 },
      { num: '5.6', title: 'Centralize Account Management', ig: 2 },
    ],
  },
  {
    controlNumber: 6, assetType: 'Users', securityFunction: 'Protect',
    safeguards: [
      { num: '6.1', title: 'Establish an Access Granting Process', ig: 1 },
      { num: '6.2', title: 'Establish an Access Revoking Process', ig: 1 },
      { num: '6.3', title: 'Require MFA for Externally-Exposed Applications', ig: 1 },
      { num: '6.4', title: 'Require MFA for Remote Network Access', ig: 1 },
      { num: '6.5', title: 'Require MFA for Administrative Access', ig: 1 },
      { num: '6.6', title: 'Establish and Maintain an Inventory of Authentication and Authorization Systems', ig: 2 },
      { num: '6.7', title: 'Centralize Access Control', ig: 2 },
      { num: '6.8', title: 'Define and Maintain Role-Based Access Control', ig: 3 },
    ],
  },
  {
    controlNumber: 7, assetType: 'Software', securityFunction: 'Protect',
    safeguards: [
      { num: '7.1', title: 'Establish and Maintain a Vulnerability Management Process', ig: 1 },
      { num: '7.2', title: 'Establish and Maintain a Remediation Process', ig: 1 },
      { num: '7.3', title: 'Perform Automated Operating System Patch Management', ig: 1 },
      { num: '7.4', title: 'Perform Automated Application Patch Management', ig: 1 },
      { num: '7.5', title: 'Perform Automated Vulnerability Scans of Internal Enterprise Assets', ig: 2 },
      { num: '7.6', title: 'Perform Automated Vulnerability Scans of Externally-Exposed Enterprise Assets', ig: 2 },
      { num: '7.7', title: 'Remediate Detected Vulnerabilities', ig: 2 },
    ],
  },
  {
    controlNumber: 8, assetType: 'Network', securityFunction: 'Detect',
    safeguards: [
      { num: '8.1', title: 'Establish and Maintain an Audit Log Management Process', ig: 1 },
      { num: '8.2', title: 'Collect Audit Logs', ig: 1 },
      { num: '8.3', title: 'Ensure Adequate Audit Log Storage', ig: 1 },
      { num: '8.4', title: 'Standardize Time Synchronization', ig: 2 },
      { num: '8.5', title: 'Collect Detailed Audit Logs', ig: 2 },
      { num: '8.6', title: 'Collect DNS Query Audit Logs', ig: 2 },
      { num: '8.7', title: 'Collect URL Request Audit Logs', ig: 2 },
      { num: '8.8', title: 'Collect Command-Line Audit Logs', ig: 2 },
      { num: '8.9', title: 'Centralize Audit Logs', ig: 2 },
      { num: '8.10', title: 'Retain Audit Logs', ig: 2 },
      { num: '8.11', title: 'Conduct Audit Log Reviews', ig: 2 },
      { num: '8.12', title: 'Collect Service Provider Logs', ig: 3 },
    ],
  },
  {
    controlNumber: 9, assetType: 'Software', securityFunction: 'Protect',
    safeguards: [
      { num: '9.1', title: 'Ensure Use of Only Fully Supported Browsers and Email Clients', ig: 1 },
      { num: '9.2', title: 'Use DNS Filtering Services', ig: 1 },
      { num: '9.3', title: 'Maintain and Enforce Network-Based URL Filters', ig: 2 },
      { num: '9.4', title: 'Restrict Unnecessary or Unauthorized Browser and Email Client Extensions', ig: 2 },
      { num: '9.5', title: 'Implement DMARC', ig: 2 },
      { num: '9.6', title: 'Block Unnecessary File Types', ig: 2 },
      { num: '9.7', title: 'Deploy and Maintain Email Server Anti-Malware Protections', ig: 2 },
    ],
  },
  {
    controlNumber: 10, assetType: 'Devices', securityFunction: 'Protect',
    safeguards: [
      { num: '10.1', title: 'Deploy and Maintain Anti-Malware Software', ig: 1 },
      { num: '10.2', title: 'Configure Automatic Anti-Malware Signature Updates', ig: 1 },
      { num: '10.3', title: 'Disable Autorun and Autoplay for Removable Media', ig: 1 },
      { num: '10.4', title: 'Configure Automatic Anti-Malware Scanning of Removable Media', ig: 2 },
      { num: '10.5', title: 'Enable Anti-Exploitation Features', ig: 2 },
      { num: '10.6', title: 'Centrally Manage Anti-Malware Software', ig: 2 },
      { num: '10.7', title: 'Use Behavior-Based Anti-Malware Software', ig: 2 },
    ],
  },
  {
    controlNumber: 11, assetType: 'Data', securityFunction: 'Recover',
    safeguards: [
      { num: '11.1', title: 'Establish and Maintain a Data Recovery Process', ig: 1 },
      { num: '11.2', title: 'Perform Automated Backups', ig: 1 },
      { num: '11.3', title: 'Protect Recovery Data', ig: 1 },
      { num: '11.4', title: 'Establish and Maintain an Isolated Instance of Recovery Data', ig: 1 },
      { num: '11.5', title: 'Test Data Recovery', ig: 2 },
    ],
  },
  {
    controlNumber: 12, assetType: 'Network', securityFunction: 'Protect',
    safeguards: [
      { num: '12.1', title: 'Ensure Network Infrastructure is Up-to-Date', ig: 1 },
      { num: '12.2', title: 'Establish and Maintain a Secure Network Architecture', ig: 2 },
      { num: '12.3', title: 'Securely Manage Network Infrastructure', ig: 2 },
      { num: '12.4', title: 'Establish and Maintain Architecture Diagram(s)', ig: 2 },
      { num: '12.5', title: 'Centralize Network Authentication, Authorization, and Auditing (AAA)', ig: 2 },
      { num: '12.6', title: 'Use of Secure Network Management and Communication Protocols', ig: 2 },
      { num: '12.7', title: 'Ensure Remote Devices Utilize a VPN and are Connecting to an Enterprise\'s AAA Infrastructure', ig: 2 },
      { num: '12.8', title: 'Establish and Maintain Dedicated Computing Resources for All Administrative Work', ig: 3 },
    ],
  },
  {
    controlNumber: 13, assetType: 'Network', securityFunction: 'Detect',
    safeguards: [
      { num: '13.1', title: 'Centralize Security Event Alerting', ig: 2 },
      { num: '13.2', title: 'Deploy a Host-Based Intrusion Detection Solution', ig: 2 },
      { num: '13.3', title: 'Deploy a Network Intrusion Detection Solution', ig: 2 },
      { num: '13.4', title: 'Perform Traffic Filtering Between Network Segments', ig: 2 },
      { num: '13.5', title: 'Manage Access Control for Remote Assets', ig: 2 },
      { num: '13.6', title: 'Collect Network Traffic Flow Logs', ig: 2 },
      { num: '13.7', title: 'Deploy a Host-Based Intrusion Prevention Solution', ig: 3 },
      { num: '13.8', title: 'Deploy a Network Intrusion Prevention Solution', ig: 3 },
      { num: '13.9', title: 'Deploy Port-Level Access Control', ig: 3 },
      { num: '13.10', title: 'Perform Application Layer Filtering', ig: 3 },
      { num: '13.11', title: 'Tune Security Event Alerting Thresholds', ig: 3 },
    ],
  },
  {
    controlNumber: 14, assetType: 'Users', securityFunction: 'Protect',
    safeguards: [
      { num: '14.1', title: 'Establish and Maintain a Security Awareness Program', ig: 1 },
      { num: '14.2', title: 'Train Workforce Members to Recognize Social Engineering Attacks', ig: 1 },
      { num: '14.3', title: 'Train Workforce Members on Authentication Best Practices', ig: 1 },
      { num: '14.4', title: 'Train Workforce Members on Data Handling Best Practices', ig: 1 },
      { num: '14.5', title: 'Train Workforce Members on Causes of Unintentional Data Exposure', ig: 1 },
      { num: '14.6', title: 'Train Workforce Members on Recognizing and Reporting Security Incidents', ig: 1 },
      { num: '14.7', title: 'Train Workforce on How to Identify and Report if Their Enterprise Assets are Missing Security Updates', ig: 1 },
      { num: '14.8', title: 'Train Workforce on the Dangers of Connecting to and Transmitting Enterprise Data Over Insecure Networks', ig: 1 },
      { num: '14.9', title: 'Conduct Role-Specific Security Awareness and Skills Training', ig: 2 },
    ],
  },
  {
    controlNumber: 15, assetType: 'Software', securityFunction: 'Identify',
    safeguards: [
      { num: '15.1', title: 'Establish and Maintain an Inventory of Service Providers', ig: 1 },
      { num: '15.2', title: 'Establish and Maintain a Service Provider Management Policy', ig: 2 },
      { num: '15.3', title: 'Classify Service Providers', ig: 2 },
      { num: '15.4', title: 'Ensure Service Provider Contracts Include Security Requirements', ig: 2 },
      { num: '15.5', title: 'Assess Service Providers', ig: 2 },
      { num: '15.6', title: 'Monitor Service Providers', ig: 3 },
      { num: '15.7', title: 'Securely Decommission Service Providers', ig: 3 },
    ],
  },
  {
    controlNumber: 16, assetType: 'Software', securityFunction: 'Protect',
    safeguards: [
      { num: '16.1', title: 'Establish and Maintain a Secure Application Development Process', ig: 1 },
      { num: '16.2', title: 'Establish and Maintain a Process to Accept and Address Software Vulnerabilities', ig: 1 },
      { num: '16.3', title: 'Perform Root Cause Analysis on Security Vulnerabilities', ig: 2 },
      { num: '16.4', title: 'Establish and Manage an Inventory of Third-Party Software Components', ig: 2 },
      { num: '16.5', title: 'Use Up-to-Date and Trusted Third-Party Software Components', ig: 2 },
      { num: '16.6', title: 'Establish and Maintain a Severity Rating System and Process for Application Vulnerabilities', ig: 2 },
      { num: '16.7', title: 'Use Standard Hardening Configuration Templates for Application Infrastructure', ig: 2 },
      { num: '16.8', title: 'Separate Production and Non-Production Systems', ig: 2 },
      { num: '16.9', title: 'Train Developers in Application Security Concepts and Secure Coding', ig: 2 },
      { num: '16.10', title: 'Apply Secure Design Principles in Application Architectures', ig: 2 },
      { num: '16.11', title: 'Leverage Vetted Modules or Services for Application Security Components', ig: 2 },
      { num: '16.12', title: 'Implement Code-Level Security Checks', ig: 3 },
      { num: '16.13', title: 'Conduct Application Penetration Testing', ig: 3 },
      { num: '16.14', title: 'Conduct Threat Modeling', ig: 3 },
    ],
  },
  {
    controlNumber: 17, assetType: 'Network', securityFunction: 'Respond',
    safeguards: [
      { num: '17.1', title: 'Designate Personnel to Manage Incident Handling', ig: 1 },
      { num: '17.2', title: 'Establish and Maintain Contact Information for Reporting Security Incidents', ig: 1 },
      { num: '17.3', title: 'Establish and Maintain an Enterprise Process for Reporting Incidents', ig: 1 },
      { num: '17.4', title: 'Establish and Maintain an Incident Response Process', ig: 2 },
      { num: '17.5', title: 'Assign Key Roles and Responsibilities', ig: 2 },
      { num: '17.6', title: 'Define Mechanisms for Communicating During Incident Response', ig: 2 },
      { num: '17.7', title: 'Conduct Routine Incident Response Exercises', ig: 2 },
      { num: '17.8', title: 'Conduct Post-Incident Reviews', ig: 2 },
      { num: '17.9', title: 'Establish and Maintain Security Incident Thresholds', ig: 3 },
    ],
  },
  {
    controlNumber: 18, assetType: 'Network', securityFunction: 'Identify',
    safeguards: [
      { num: '18.1', title: 'Establish and Maintain a Penetration Testing Program', ig: 2 },
      { num: '18.2', title: 'Perform Periodic External Penetration Tests', ig: 2 },
      { num: '18.3', title: 'Remediate Penetration Test Findings', ig: 2 },
      { num: '18.4', title: 'Validate Security Measures', ig: 3 },
      { num: '18.5', title: 'Perform Periodic Internal Penetration Tests', ig: 3 },
    ],
  },
];

async function seed() {
  console.log('🌱 Starting CIS Controls v8.1 seed...');

  // Clear existing data
  console.log('  Clearing existing CIS data...');
  await db.delete(cisSafeguards);
  await db.delete(cisControls);

  // Insert controls
  console.log('  Inserting 18 CIS Controls...');
  const insertedControls: Array<{ id: string; controlNumber: number }> = [];

  for (const control of controls) {
    const [inserted] = await db
      .insert(cisControls)
      .values({
        controlNumber: control.controlNumber,
        title: control.title,
        description: control.description,
        why: control.why,
      })
      .returning({ id: cisControls.id, controlNumber: cisControls.controlNumber });
    insertedControls.push(inserted);
    console.log(`    ✓ Control ${control.controlNumber}: ${control.title}`);
  }

  // Insert safeguards
  let totalSafeguards = 0;
  console.log('  Inserting safeguards...');

  for (const cs of controlSafeguards) {
    const control = insertedControls.find((c) => c.controlNumber === cs.controlNumber);
    if (!control) {
      console.error(`  ✗ Control ${cs.controlNumber} not found!`);
      continue;
    }

    for (const sg of cs.safeguards) {
      // IG flags are cumulative: IG1 -> all true, IG2 -> ig2+ig3 true, IG3 -> only ig3 true
      const ig1 = sg.ig === 1;
      const ig2 = sg.ig <= 2;
      const ig3 = true; // All safeguards are in IG3

      await db.insert(cisSafeguards).values({
        controlId: control.id,
        safeguardNumber: sg.num,
        title: sg.title,
        description: `Safeguard ${sg.num}: ${sg.title}`,
        assetType: cs.assetType,
        securityFunction: cs.securityFunction,
        implementationGroup1: ig1,
        implementationGroup2: ig2,
        implementationGroup3: ig3,
      });
      totalSafeguards++;
    }
    console.log(`    ✓ Control ${cs.controlNumber}: ${cs.safeguards.length} safeguards inserted`);
  }

  console.log(`\n✅ Seed complete: 18 controls, ${totalSafeguards} safeguards`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
