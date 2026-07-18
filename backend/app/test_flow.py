import httpx
import os

def run_integration_test():
    client = httpx.Client(base_url="http://localhost:8000/api/v1")
    print("Testing backend student application flow...")
    
    # 1. Login
    login_res = client.post("/auth/login", json={
        "email": "iit.student@iitb.ac.in",
        "password": "Test@12345"
    })
    if login_res.status_code != 200:
        print(f"Login failed: {login_res.text}")
        return
        
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[OK] Successfully logged in as IIT student")
    
    # 2. Get Profile
    profile_res = client.get("/students/me", headers=headers)
    assert profile_res.status_code == 200, f"Profile fetch failed: {profile_res.text}"
    profile = profile_res.json()
    assert profile["college"]["category"] == "IIT", f"Expected IIT category, got {profile['college']['category']}"
    assert profile["discipline"] == "IT", f"Expected IT discipline, got {profile['discipline']}"
    print(f"[OK] Profile retrieved: {profile['user']['first_name']} {profile['user']['last_name']} from {profile['college']['name']}")

    # 3. List Projects
    projects_res = client.get("/projects", params={"status_filter": "Approved"}, headers=headers)
    assert projects_res.status_code == 200, f"Projects list failed: {projects_res.text}"
    projects = projects_res.json()
    assert len(projects) > 0, "No approved projects returned!"
    # Verify that IIT student can see projects
    print(f"[OK] Verified list_projects returns {len(projects)} approved projects")

    # Clean up any existing application draft/active application to ensure a clean run
    # Let's list current applications
    apps_res = client.get("/applications", headers=headers)
    assert apps_res.status_code == 200
    for app in apps_res.json():
        if app["status"] not in ["Completed", "Rejected", "Offer Rejected"]:
            del_res = client.delete(f"/applications/{app['id']}", headers=headers)
            print(f"[OK] Cleaned up existing active/draft application #{app['id']} in state {app['status']}")

    # 4. Create Application Draft
    pref1 = projects[0]["id"]
    pref2 = projects[1]["id"]
    pref3 = projects[2]["id"]
    
    draft_payload = {
        "sector": "Technical",
        "statement_of_purpose": "Why do you think you are suitable for the Project?\nI have extensive cloud development experience.\n\nWhat is your overall Understanding of the Project?\nI understand cloud telemetry and yield prediction algorithms.\n\nWhat are the Skills / Competencies that will enable you to complete the Project?\nI am skilled in Python, FastAPI and React frontend framework.\n\nWhat are the Learning Opportunities you see for yourself?\nI look forward to learning scalable enterprise system designs.",
        "project_preference_1_id": pref1,
        "project_preference_2_id": pref2,
        "project_preference_3_id": pref3
    }
    
    create_res = client.post("/applications", json=draft_payload, headers=headers)
    assert create_res.status_code == 201, f"Failed to create draft: {create_res.text}"
    draft = create_res.json()
    assert draft["status"] == "Draft", f"Expected status 'Draft', got {draft['status']}"
    assert draft["project_preference_1_id"] == pref1, "Preference 1 mismatch"
    assert draft["project_preference_2_id"] == pref2, "Preference 2 mismatch"
    assert draft["project_preference_3_id"] == pref3, "Preference 3 mismatch"
    print(f"[OK] Application draft #{draft['id']} created successfully with project preferences")

    # 5. File Upload Format Validations
    # Let's create dummy files
    dummy_pdf = b"%PDF-1.4 dummy pdf content"
    dummy_png = b"\x89PNG\r\n\x1a\n dummy png content"
    dummy_jpg = b"\xff\xd8\xff dummy jpg content"
    
    # Test 5.1: Invalid Resume format (sending PNG instead of PDF)
    files_invalid_resume = {
        "resume": ("resume.png", dummy_png, "image/png"),
        "college_id": ("college_id.pdf", dummy_pdf, "application/pdf"),
        "aadhar_card": ("aadhar.png", dummy_png, "image/png"),
        "photo": ("photo.jpg", dummy_jpg, "image/jpeg")
    }
    submit_res = client.post(f"/applications/{draft['id']}/submit", files=files_invalid_resume, headers=headers)
    assert submit_res.status_code == 400, "Should reject non-PDF resume"
    assert "Invalid file format for Resume" in submit_res.json()["detail"]
    print("[OK] Successfully rejected invalid resume file format (non-PDF)")

    # Test 5.2: Invalid Photo format (sending PDF instead of JPG)
    files_invalid_photo = {
        "resume": ("resume.pdf", dummy_pdf, "application/pdf"),
        "college_id": ("college_id.pdf", dummy_pdf, "application/pdf"),
        "aadhar_card": ("aadhar.png", dummy_png, "image/png"),
        "photo": ("photo.pdf", dummy_pdf, "application/pdf")
    }
    submit_res = client.post(f"/applications/{draft['id']}/submit", files=files_invalid_photo, headers=headers)
    assert submit_res.status_code == 400, "Should reject non-JPG photograph"
    assert "Invalid file format for Photograph" in submit_res.json()["detail"]
    print("[OK] Successfully rejected invalid photo file format (non-JPG)")

    # Test 5.3: Valid uploads
    files_valid = {
        "resume": ("resume.pdf", dummy_pdf, "application/pdf"),
        "college_id": ("college_id.png", dummy_png, "image/png"),
        "aadhar_card": ("aadhar.pdf", dummy_pdf, "application/pdf"),
        "photo": ("photo.jpg", dummy_jpg, "image/jpeg")
    }
    submit_res = client.post(f"/applications/{draft['id']}/submit", files=files_valid, headers=headers)
    assert submit_res.status_code == 200, f"Failed to submit application: {submit_res.text}"
    app_submitted = submit_res.json()
    assert app_submitted["status"] == "Pending College Review", f"Expected 'Pending College Review', got {app_submitted['status']}"
    print(f"[OK] Application #{draft['id']} submitted successfully with 4 files")

    # 6. Download PDF Application Form
    download_res = client.get(f"/applications/{draft['id']}/download", headers=headers)
    assert download_res.status_code == 200, f"Failed to download application PDF: {download_res.text}"
    assert download_res.content.startswith(b"%PDF"), "Downloaded file is not a valid PDF document"
    
    # Save a copy locally to verify layout if desired
    with open("SAIL_Application_Form_Test.pdf", "wb") as f:
        f.write(download_res.content)
    print("[OK] Application Form PDF generated and downloaded successfully (saved as SAIL_Application_Form_Test.pdf)")
    
    print("\n================================================")
    print("ALL INTEGRATION TESTS PASSED SUCCESSFULLY!")
    print("================================================")

if __name__ == "__main__":
    run_integration_test()
