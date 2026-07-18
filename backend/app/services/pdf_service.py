import os
from datetime import datetime, date
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from app.core.config import settings

def generate_offer_letter_pdf(
    student_name: str,
    college_name: str,
    discipline: str,
    duration_months: int,
    stipend_amount: float,
    output_filename: str
) -> str:
    file_path = os.path.join(settings.UPLOAD_DIR, "offers", output_filename)
    doc = SimpleDocTemplate(file_path, pagesize=letter,
                            rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
    story = []
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#002B49'), # SAIL Dark Blue
        alignment=1, # Center
        spaceAfter=20
    )
    
    body_style = ParagraphStyle(
        'BodyStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=16,
        spaceAfter=12
    )

    bold_body_style = ParagraphStyle(
        'BoldBody',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    header_text = "STEEL AUTHORITY OF INDIA LIMITED (SAIL)"
    story.append(Paragraph(header_text, title_style))
    story.append(Paragraph("MANAGEMENT TRAINING INSTITUTE / STEEL DEVELOPMENT DIVISION", ParagraphStyle('Sub', parent=title_style, fontSize=12, leading=14)))
    story.append(Spacer(1, 20))

    date_str = datetime.now().strftime("%B %d, %Y")
    story.append(Paragraph(f"<b>Date:</b> {date_str}", body_style))
    story.append(Spacer(1, 10))

    story.append(Paragraph(f"To,<br/><b>{student_name}</b><br/>{college_name}", body_style))
    story.append(Spacer(1, 15))

    story.append(Paragraph("<b>Subject: Offer of Summer / Project Internship at SAIL</b>", bold_body_style))
    story.append(Spacer(1, 10))

    intro_text = (
        f"Dear {student_name},<br/><br/>"
        f"With reference to your application and subsequent interview, we are pleased to offer you a "
        f"Project Internship in the <b>{discipline}</b> sector at Steel Authority of India Limited. "
        f"The details of your internship are outlined below:"
    )
    story.append(Paragraph(intro_text, body_style))
    story.append(Spacer(1, 10))

    # Details table
    data = [
        [Paragraph("<b>Parameter</b>", bold_body_style), Paragraph("<b>Details</b>", bold_body_style)],
        ["Institution", college_name],
        ["Discipline / Track", discipline],
        ["Nominal Duration", f"{duration_months} Months"],
        ["Monthly Stipend", f"INR {stipend_amount:,.2f} (Subject to attendance verification)"],
        ["Internship Period", f"2 - 4 Months (Non-extendable)"]
    ]
    t = Table(data, colWidths=[200, 300])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5F1F6')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,0), 8),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor('#CCCCCC')),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t)
    story.append(Spacer(1, 20))

    terms_text = (
        "<b>Terms & Conditions:</b><br/>"
        "1. You must report on the scheduled date. If you fail to join within 7 days, this offer stands cancelled.<br/>"
        "2. Payment of stipend is strictly subject to the submission of approved monthly progress reports and attendance verification.<br/>"
        "3. You must maintain strict confidentiality regarding all SAIL designs, files, and proprietary databases.<br/>"
        "4. This internship does not guarantee or imply any employment or preference in recruitment at SAIL."
    )
    story.append(Paragraph(terms_text, body_style))
    story.append(Spacer(1, 30))

    story.append(Paragraph("Yours faithfully,<br/><br/><br/><b>For Steel Authority of India Limited (SAIL)</b><br/>Authorized HR Representative", body_style))

    doc.build(story)
    return file_path


def generate_certificate_pdf(
    student_name: str,
    college_name: str,
    project_title: str,
    guide_name: str,
    plant_name: str,
    start_date: date,
    end_date: date,
    certificate_no: str,
    output_filename: str
) -> str:
    file_path = os.path.join(settings.UPLOAD_DIR, "certificates", output_filename)
    doc = SimpleDocTemplate(file_path, pagesize=letter,
                            rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
    story = []
    styles = getSampleStyleSheet()

    # Custom certificate styles
    cert_title = ParagraphStyle(
        'CertTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor('#002B49'),
        alignment=1,
        spaceAfter=10
    )
    
    cert_subtitle = ParagraphStyle(
        'CertSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=16,
        textColor=colors.HexColor('#C8102E'), # Accent red
        alignment=1,
        spaceAfter=30
    )

    cert_body = ParagraphStyle(
        'CertBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=12,
        leading=20,
        alignment=1,
        spaceAfter=15
    )

    logo_dummy = Paragraph("<b>STEEL AUTHORITY OF INDIA LIMITED</b>", ParagraphStyle('Logo', parent=cert_title, fontSize=16, leading=18))
    story.append(logo_dummy)
    story.append(Spacer(1, 10))
    story.append(Paragraph("CERTIFICATE OF COMPLETION", cert_title))
    story.append(Paragraph("SAIL Internship Program", cert_subtitle))
    story.append(Spacer(1, 20))

    start_str = start_date.strftime("%d-%b-%Y")
    end_str = end_date.strftime("%d-%b-%Y")

    body_text = (
        f"This is to certify that <b>{student_name}</b>, a student of <b>{college_name}</b>, "
        f"has successfully completed a summer/project internship with Steel Authority of India Limited at <b>{plant_name}</b>. "
        f"The internship was conducted from <b>{start_str}</b> to <b>{end_str}</b>.<br/><br/>"
        f"During this tenure, they worked on the project titled:<br/>"
        f"<b>\"{project_title}\"</b><br/>"
        f"under the supervision of <b>{guide_name}</b>."
    )
    story.append(Paragraph(body_text, cert_body))
    story.append(Spacer(1, 40))

    # Add certificate details table at bottom
    details_data = [
        [f"Certificate No: {certificate_no}", f"Date of Issue: {datetime.now().strftime('%d-%b-%Y')}"],
        ["Evaluated By: Project Guide & Plant HRD", "Authorized Signatory: Admin MTI/SDTD"]
    ]
    t = Table(details_data, colWidths=[250, 250])
    t.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t)

    doc.build(story)
    return file_path


def generate_attendance_sheet_pdf(
    student_name: str,
    records: list, # List of dicts with 'date' and 'status'
    output_filename: str
) -> str:
    file_path = os.path.join(settings.UPLOAD_DIR, "reports", output_filename)
    doc = SimpleDocTemplate(file_path, pagesize=letter,
                            rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
    story = []
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'Title',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=16,
        textColor=colors.HexColor('#002B49'),
        spaceAfter=15
    )

    story.append(Paragraph(f"SAIL Internship - Attendance Audit Sheet", title_style))
    story.append(Paragraph(f"<b>Intern Name:</b> {student_name}", styles['Normal']))
    story.append(Paragraph(f"<b>Generated At:</b> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", styles['Normal']))
    story.append(Spacer(1, 15))

    # Table of records
    table_data = [["#", "Date", "Status", "Marked Time"]]
    for idx, r in enumerate(records):
        table_data.append([
            str(idx+1),
            r.date.strftime("%Y-%m-%d"),
            r.status,
            r.marked_time.strftime("%H:%M:%S") if r.marked_time else "N/A"
        ])
    
    t = Table(table_data, colWidths=[50, 150, 150, 150])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5F1F6')),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor('#CCCCCC')),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t)
    
    doc.build(story)
    return file_path


def generate_payment_notification_pdf(
    student_name: str,
    bank_name: str,
    account_no: str,
    ifsc: str,
    month: str,
    amount: float,
    output_filename: str
) -> str:
    file_path = os.path.join(settings.UPLOAD_DIR, "reports", output_filename)
    doc = SimpleDocTemplate(file_path, pagesize=letter,
                            rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
    story = []
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'Title',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=16,
        textColor=colors.HexColor('#002B49'),
        spaceAfter=15
    )

    story.append(Paragraph("SAIL Internship - Stipend Payment Advice", title_style))
    story.append(Spacer(1, 10))

    body_text = (
        f"This is a payment notification for the internship stipend disbursement. "
        f"The finance division has approved and authorized the bank transfer for the following intern:"
    )
    story.append(Paragraph(body_text, styles['Normal']))
    story.append(Spacer(1, 15))

    data = [
        ["Intern Name", student_name],
        ["Billing Month", month],
        ["Approved Stipend", f"INR {amount:,.2f}"],
        ["Bank Name", bank_name],
        ["Account Number", account_no],
        ["IFSC Code", ifsc],
        ["Disbursement Status", "Approved by Admin (Sent to Bank)"]
    ]
    t = Table(data, colWidths=[200, 300])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#E5F1F6')),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor('#CCCCCC')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t)
    
    story.append(Spacer(1, 40))
    story.append(Paragraph("<b>Note:</b> This document is electronically generated and requires no physical signature.", styles['Italic']))

    doc.build(story)
    return file_path


def generate_application_form_pdf(
    application_id: int,
    status: str,
    student_name: str,
    email: str,
    mobile: str,
    enrollment_no: str,
    college_name: str,
    college_category: str,
    branch: str,
    cgpa: float,
    discipline: str,
    sector: str,
    statement_of_purpose: str,
    pref1_title: str,
    pref1_desc: str,
    pref2_title: str,
    pref2_desc: str,
    pref3_title: str,
    pref3_desc: str,
    output_filename: str
) -> str:
    file_path = os.path.join(settings.UPLOAD_DIR, "applications", output_filename)
    doc = SimpleDocTemplate(file_path, pagesize=letter,
                            rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
    story = []
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#002B49'), # SAIL Dark Blue
        alignment=1, # Center
        spaceAfter=5
    )
    
    subtitle_style = ParagraphStyle(
        'SubTitleStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#C8102E'), # Accent red
        alignment=1,
        spaceAfter=15
    )

    section_style = ParagraphStyle(
        'SectionStyle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=14,
        textColor=colors.HexColor('#002B49'),
        spaceBefore=12,
        spaceAfter=6
    )

    body_style = ParagraphStyle(
        'BodyStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        spaceAfter=6
    )

    bold_body_style = ParagraphStyle(
        'BoldBody',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    italic_style = ParagraphStyle(
        'ItalicStyle',
        parent=body_style,
        fontName='Helvetica-Oblique'
    )

    story.append(Paragraph("STEEL AUTHORITY OF INDIA LIMITED (SAIL)", title_style))
    story.append(Paragraph("SAIL INTERNSHIP MANAGEMENT SYSTEM (SIMS) — APPLICATION FORM", subtitle_style))
    story.append(Spacer(1, 10))

    # Basic Info Table
    info_data = [
        [Paragraph("<b>Application ID:</b>", bold_body_style), f"SAIL-APP-{application_id}", Paragraph("<b>Status:</b>", bold_body_style), status],
        [Paragraph("<b>Student Name:</b>", bold_body_style), student_name, Paragraph("<b>Email ID:</b>", bold_body_style), email],
        [Paragraph("<b>Mobile:</b>", bold_body_style), mobile, Paragraph("<b>Enrollment No:</b>", bold_body_style), enrollment_no],
        [Paragraph("<b>College Name:</b>", bold_body_style), college_name, Paragraph("<b>College Category:</b>", bold_body_style), college_category],
        [Paragraph("<b>Branch / Discipline:</b>", bold_body_style), f"{branch} / {discipline}", Paragraph("<b>CGPA / GPA:</b>", bold_body_style), f"{cgpa}"],
        [Paragraph("<b>Applied Sector:</b>", bold_body_style), sector, Paragraph("<b>Generated At:</b>", bold_body_style), datetime.now().strftime('%d-%b-%Y %H:%M:%S')]
    ]
    t = Table(info_data, colWidths=[120, 150, 100, 150])
    t.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CCCCCC')),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t)
    story.append(Spacer(1, 10))

    # Project Preferences Table
    story.append(Paragraph("PROJECT PREFERENCES", section_style))
    pref_data = [
        [Paragraph("<b>Preference</b>", bold_body_style), Paragraph("<b>Project Title & Description</b>", bold_body_style)]
    ]
    
    prefs = [
        ("Preference 1", pref1_title, pref1_desc),
        ("Preference 2", pref2_title, pref2_desc),
        ("Preference 3", pref3_title, pref3_desc)
    ]
    for label, title, desc in prefs:
        if title:
            desc_text = desc if desc else "No description provided."
            pref_data.append([
                label,
                Paragraph(f"<b>{title}</b><br/>{desc_text}", body_style)
            ])
        else:
            pref_data.append([label, Paragraph("No preference selected / not applicable", italic_style)])

    t_pref = Table(pref_data, colWidths=[100, 420])
    t_pref.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E5F1F6')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CCCCCC')),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_pref)
    story.append(Spacer(1, 10))

    # Statement of Purpose
    story.append(Paragraph("STATEMENT OF PURPOSE (SOP)", section_style))
    if statement_of_purpose:
        parts = statement_of_purpose.split('\n\n')
        for part in parts:
            lines = part.split('\n')
            if len(lines) >= 2:
                story.append(Paragraph(f"<b>{lines[0]}</b>", bold_body_style))
                story.append(Paragraph(lines[1], body_style))
                story.append(Spacer(1, 3))
            else:
                story.append(Paragraph(part, body_style))
    else:
        story.append(Paragraph("No Statement of Purpose submitted.", italic_style))

    story.append(Spacer(1, 15))
    story.append(Paragraph("<b>Declaration:</b> I hereby declare that the particulars given above are true and correct to the best of my knowledge and belief. In case any information is found to be false, my candidature/internship is liable to be terminated immediately.", bold_body_style))
    story.append(Spacer(1, 30))
    story.append(Paragraph("<b>Note:</b> This is a system-generated document. No signature is required.", italic_style))

    doc.build(story)
    return file_path
