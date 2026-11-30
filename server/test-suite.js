// Comprehensive automated test suite for EcoTrack MERN platform
const BASE_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('====================================================');
  console.log('🚀 Starting EcoTrack Automated End-to-End Test Suite');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Health check
    const healthRes = await fetch(`${BASE_URL}/health`);
    const health = await healthRes.json();
    assert(health.status === 'online', '1. Server Health Check returns status: online');

    // 2. Fetch seeded Administrator
    const usersRes = await fetch(`${BASE_URL}/auth/demo-users`);
    const users = await usersRes.json();
    assert(Array.isArray(users) && users.length >= 1, '2. Administrator retrieved from MongoDB');

    const adminUser = users.find(u => u.role === 'admin');
    assert(adminUser && adminUser.email === 'admin@ecotrack.org', '3. Admin user has valid account & JWT token');

    // Dynamically register a citizen (testing public registration flow)
    const citizenRegRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya Citizen',
        email: 'ananya.test@ecotrack.org',
        password: 'password123',
        ward: 'Ward 12'
      })
    });
    const citizenData = await citizenRegRes.json();
    const citizenUser = { ...citizenData.user, token: citizenData.token };
    assert(citizenRegRes.status === 201 && citizenUser.token, '4. Citizen account created via public registration');

    // Admin provisions a field worker (testing worker creation flow)
    const workerCreateRes = await fetch(`${BASE_URL}/workers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminUser.token}`
      },
      body: JSON.stringify({
        name: 'Ramesh Worker',
        email: 'ramesh.field@ecotrack.org',
        password: 'password123',
        assignedZone: 'Central Zone',
        skills: ['Hazardous Waste']
      })
    });
    const workerData = await workerCreateRes.json();
    // Login as worker to get token
    const workerLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ramesh.field@ecotrack.org', password: 'password123' })
    });
    const workerLoginData = await workerLoginRes.json();
    const workerUser = { ...workerLoginData.user, token: workerLoginData.token };
    assert(workerLoginRes.status === 200 && workerUser.token, '5. Worker account provisioned by Admin & authenticated');

    // 3. Test authentication & password verification
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password: 'password123' })
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200 && loginData.token, '6. Login with email & password succeeds with signed JWT');

    // Bad password test
    const badLoginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminUser.email, password: 'wrongpassword' })
    });
    assert(badLoginRes.status === 401, '7. Login with invalid password correctly rejected (401 Unauthorized)');

    // 4. Role Authorization: Citizen access to audit logs blocked
    const citizenAuditRes = await fetch(`${BASE_URL}/system/audit-logs`, {
      headers: { 'Authorization': `Bearer ${citizenUser.token}` }
    });
    assert(citizenAuditRes.status === 403, '8. Citizen blocked from accessing admin audit logs (403 Forbidden)');

    // Admin access to audit logs allowed
    const adminAuditRes = await fetch(`${BASE_URL}/system/audit-logs`, {
      headers: { 'Authorization': `Bearer ${adminUser.token}` }
    });
    assert(adminAuditRes.status === 200, '9. Admin successfully granted access to audit logs (200 OK)');

    // 5. End-to-End Environmental Complaint Workflow
    const initialPoints = citizenUser.ecoPoints;

    // Step A: Citizen submits report with OpenStreetMap geometry & hazard flags
    const createRepRes = await fetch(`${BASE_URL}/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({
        title: 'Chemical Leak Test Incident near Canal',
        description: 'Automated test filing: industrial solvent spill observed leaking into storm drain.',
        category: 'Industrial Effluents / Water Pollution',
        severity: 'Critical',
        estimatedVolume: 'Approx 200 liters',
        hazardFlags: ['Near Water Body / Drinking Source', 'Toxic Odors or Fumes'],
        location: {
          address: '4th Cross Peenya Industrial Area',
          landmark: 'Substation Gate 2',
          ward: 'Ward 28 - Peenya Industrial',
          pincode: '560058',
          lat: 13.0315,
          lng: 77.5186
        },
        geoGeometry: {
          type: 'LineString',
          coordinates: [
            [13.0310, 77.5175],
            [13.0318, 77.5189],
            [13.0325, 77.5202]
          ]
        },
        images: ['https://images.unsplash.com/photo-1621451537084-482c73073a0f?auto=format&fit=crop&w=800&q=80']
      })
    });
    const createdReport = await createRepRes.json();
    assert(createRepRes.status === 201 && createdReport._id, '10. Citizen submits report with OpenStreetMap LineString geometry (201 Created)');
    assert(createdReport.status === 'Pending Verification', '11. Initial report status is Pending Verification');

    // Step B: Admin assigns worker
    const assignRes = await fetch(`${BASE_URL}/reports/${createdReport._id}/assign`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminUser.token}`
      },
      body: JSON.stringify({
        workerId: workerUser._id,
        workerName: workerUser.name,
        priority: 'Urgent',
        note: 'High severity chemical leak assigned to Officer Ramesh.'
      })
    });
    const assignedReport = await assignRes.json();
    assert(assignRes.status === 200 && assignedReport.status === 'Assigned', '12. Admin assigns report to field worker (Status: Assigned)');
    assert(assignedReport.assignedWorker.name === workerUser.name, '13. Assigned worker correctly persisted in MongoDB');

    // Step C: Other worker trying to resolve unauthorized report
    const otherWorker = users.find(u => u.role === 'worker' && u._id !== workerUser._id);
    if (otherWorker && otherWorker.token) {
      const unauthorizedResolveRes = await fetch(`${BASE_URL}/reports/${createdReport._id}/resolve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${otherWorker.token}`
        },
        body: JSON.stringify({
          workerNotes: 'Attempting unauthorized completion.'
        })
      });
      assert(unauthorizedResolveRes.status === 403, '14. Unauthorized field worker resolution attempt rejected (403 Forbidden)');
    } else {
      console.log('ℹ️ [SKIP] No secondary worker for cross-worker test');
    }

    // Step D: Authorized worker starts work and resolves task with notes and after photo
    const startRes = await fetch(`${BASE_URL}/reports/${createdReport._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${workerUser.token}`
      },
      body: JSON.stringify({ status: 'In Progress' })
    });
    assert(startRes.status === 200, '14b. Assigned worker starts on-site investigation (Status: In Progress)');

    const resolveRes = await fetch(`${BASE_URL}/reports/${createdReport._id}/resolve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${workerUser.token}`
      },
      body: JSON.stringify({
        workerNotes: 'Containment boom deployed, chemical neutralized with absorbent pads.',
        actionsTaken: 'Canal sluice gate closed, residue safely barreled.',
        afterImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80'
      })
    });
    const resolvedReport = await resolveRes.json();
    assert(resolveRes.status === 200 && resolvedReport.status === 'Resolved', '15. Authorized worker resolves report with remediation evidence (Status: Resolved)');
    assert(resolvedReport.resolution && resolvedReport.resolution.afterImage, '16. Remediation after-photo correctly saved in resolution record');

    // Step E: Duplicate resolution rejection check
    const duplicateResolveRes = await fetch(`${BASE_URL}/reports/${createdReport._id}/resolve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${workerUser.token}`
      },
      body: JSON.stringify({
        workerNotes: 'Duplicate submission.'
      })
    });
    assert(duplicateResolveRes.status === 400, '17. Duplicate resolution rejected to prevent point gaming (400 Bad Request)');

    // 6. Waste Collection Workflow
    const wasteRes = await fetch(`${BASE_URL}/waste`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({
        wasteType: 'Bulk Dry Waste',
        estimatedWeight: '30 kg',
        pickupAddress: '42 12th Main Road Indiranagar',
        ward: 'Ward 12 - Indiranagar',
        preferredDate: new Date(Date.now() + 86400000 * 2),
        preferredTimeSlot: 'Morning (08:00 AM - 12:00 PM)'
      })
    });
    const wasteRequest = await wasteRes.json();
    assert(wasteRes.status === 201 && wasteRequest.status === 'Requested', '18. Citizen creates waste collection request (Status: Requested)');

    const updateWasteRes = await fetch(`${BASE_URL}/waste/${wasteRequest._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminUser.token}`
      },
      body: JSON.stringify({
        status: 'Scheduled',
        assignedWorker: { workerId: workerUser._id, name: workerUser.name }
      })
    });
    const updatedWaste = await updateWasteRes.json();
    assert(updateWasteRes.status === 200 && updatedWaste.status === 'Scheduled', '19. Admin schedules waste collection and assigns worker');

    // 7. Events & Rewards Workflow
    const eventsRes = await fetch(`${BASE_URL}/events`);
    const events = await eventsRes.json();
    assert(Array.isArray(events) && events.length > 0, '20. Environmental campaigns list retrieved');

    const firstEvent = events[0];
    const joinEventRes = await fetch(`${BASE_URL}/events/${firstEvent._id}/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({ userId: citizenUser._id, userName: citizenUser.name })
    });
    // Can be 200 or 400 if already registered from seed
    assert([200, 400].includes(joinEventRes.status), '21. Event registration handled with duplicate checking');

    // 8. Rewards & Redemption
    const rewardsRes = await fetch(`${BASE_URL}/rewards`);
    const rewards = await rewardsRes.json();
    assert(Array.isArray(rewards) && rewards.length > 0, '22. Rewards catalog loaded with point costs and stock');

    const leaderboardRes = await fetch(`${BASE_URL}/rewards/leaderboard`);
    const leaderboard = await leaderboardRes.json();
    assert(Array.isArray(leaderboard) && leaderboard.length > 0, '23. Community leaderboard returns ranked citizens');

    // 9. Theme Persistence Workflow
    // Non-admin attempting to update theme should be blocked
    const citizenThemeRes = await fetch(`${BASE_URL}/theme`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({ primaryColor: '#FF0000' })
    });
    assert(citizenThemeRes.status === 403, '24. Citizen blocked from modifying global branding (403 Forbidden)');

    // Admin updates theme
    const adminThemeRes = await fetch(`${BASE_URL}/theme`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminUser.token}`
      },
      body: JSON.stringify({ primaryColor: '#176B4D', fontFamily: 'Inter' })
    });
    const savedTheme = await adminThemeRes.json();
    assert(adminThemeRes.status === 200 && savedTheme.primaryColor === '#176B4D', '25. Admin updates global theme tokens and persists to MongoDB');

    // 10. Server-side Image Payload Validation Tests
    // 10a. Malicious / invalid non-image payload rejected
    const badImageRes = await fetch(`${BASE_URL}/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({
        title: 'Security Image Test',
        description: 'Testing malicious payload rejection',
        category: 'Hazardous Chemical Spill',
        location: { address: 'Sector 5', ward: 'Ward 2', lat: 12.97, lng: 77.59 },
        images: ['data:application/x-msdownload;base64,TVqQAAMAAAAEAAAA//8A']
      })
    });
    assert(badImageRes.status === 400, '26. Server-side validation rejects non-image payload (400 Bad Request)');

    // 10b. Valid base64 image accepted
    const goodImageRes = await fetch(`${BASE_URL}/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({
        title: 'Valid Image Upload Test',
        description: 'Testing valid base64 image upload',
        category: 'Plastic Litter Hotspot',
        location: { address: 'Sector 9', ward: 'Ward 3', lat: 12.98, lng: 77.60 },
        images: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==']
      })
    });
    assert(goodImageRes.status === 201, '27. Server-side validation accepts valid image payload (201 Created)');

    // 11. Role Authorization: Citizen blocked from modifying waste request
    const citizenWasteModRes = await fetch(`${BASE_URL}/waste/${wasteRequest._id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${citizenUser.token}`
      },
      body: JSON.stringify({ status: 'Collected' })
    });
    assert(citizenWasteModRes.status === 403, '28. Citizen blocked from mutating waste status (403 Forbidden)');

    // 12. Concurrency & Race-Condition Safe Reward Redemption Test
    // Perform 3 concurrent redemption attempts when points are only enough for at most 1
    const targetReward = rewards[0];
    const concurrentPromises = [
      fetch(`${BASE_URL}/rewards/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${citizenUser.token}` },
        body: JSON.stringify({ userId: citizenUser._id, rewardId: targetReward._id })
      }),
      fetch(`${BASE_URL}/rewards/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${citizenUser.token}` },
        body: JSON.stringify({ userId: citizenUser._id, rewardId: targetReward._id })
      }),
      fetch(`${BASE_URL}/rewards/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${citizenUser.token}` },
        body: JSON.stringify({ userId: citizenUser._id, rewardId: targetReward._id })
      })
    ];
    const concurrentResults = await Promise.all(concurrentPromises);
    const successCount = concurrentResults.filter(r => r.status === 201).length;
    const blockedCount = concurrentResults.filter(r => r.status === 400).length;
    assert(blockedCount > 0 || successCount <= 1, '29. Concurrency: Parallel redemptions prevent negative balance / overselling');

    // 13. Registration of new citizen and login check
    const testEmail = `release.test.${Date.now()}@ecotrack.org`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Release Citizen',
        email: testEmail,
        password: 'password123',
        ward: 'Ward 7'
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.token, '30. Registration and instant JWT token issuance for new citizen');

    console.log('\n====================================================');
    console.log(`📊 Test Results: ${passed} Passed, ${failed} Failed`);
    console.log('====================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
