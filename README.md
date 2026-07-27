# 🔐 Privacy Manager - Chrome Extension

Privacy Manager is a Chrome Extension developed to enhance users' online privacy by detecting trackers, managing cookies, analyzing privacy policies, and simplifying GDPR requests.

The extension combines browser security, privacy engineering, and web technologies to provide users with greater transparency and control over their personal data while browsing.

---

## 🚀 Features

### 🍪 Cookie Management
- Display cookies associated with the current website.
- Classify cookies into:
  - First-Party
  - Third-Party
  - Tracking
  - Session
  - Security
  - Normal
- Delete unwanted cookies directly from the extension.

### 🛡️ Tracker Detection & Blocking
- Detect common tracking services.
- Block known tracking domains.
- Enable or disable tracker blocking with a single click.
- Display the number of detected and blocked trackers.

### 🤖 Smart Privacy Analysis
- Analyze website privacy policies using keyword-based NLP.
- Detect whether a website:
  - Collects user data
  - Shares data with third parties
  - Sells user information
- Generate a Privacy Score to help users evaluate website privacy.

### 📄 GDPR Request Generator
Generate ready-to-use GDPR requests including:
- Data Access Request (Article 15)
- Data Deletion Request (Article 17)

### 📧 Automatic Email Preparation
- Extract contact email addresses from websites.
- Prioritize privacy-related emails such as:
  - privacy@
  - gdpr@
  - dpo@
  - support@
- Automatically prepare the generated GDPR request for sending through Gmail.

---

## 🛠️ Technologies Used

- JavaScript (ES6)
- HTML5
- CSS3
- Chrome Extension Manifest V3
- Chrome Cookies API
- Chrome Storage API
- Chrome WebRequest API
- Declarative Net Request API
- Chrome Scripting API

---

## 📂 Project Structure

```
privacy-manager/
│
├── manifest.json
├── background.js
├── popup.html
├── popup.js
├── rules.json
└── README.md
```

---

## 📸 Screenshots

### Privacy Manager Interface

> Add a screenshot here.

### Tracker Detection

> Add a screenshot here.

### GDPR Request Generator

> Add a screenshot here.

---

## 🎯 Learning Outcomes

This project improved my practical skills in:

- Browser Extension Development
- Web Security
- Privacy Engineering
- Chrome Extension APIs
- JavaScript
- GDPR Compliance
- Network Request Monitoring
- Cookie Management
- Tracker Detection

---

## 🚀 Future Improvements

- AI-powered privacy policy analysis using Large Language Models (LLMs)
- Advanced tracker classification using Machine Learning
- Export privacy reports as PDF
- Dark Mode support
- Firefox and Microsoft Edge compatibility
- CCPA support

---

## 👨‍💻 Author

**Yousif Mahmoud**

Cyber Security Student

Elsewedy University of Technology

---

## ⭐ Project Goal

The goal of this project is to empower users with practical privacy tools that help them understand how websites collect and process personal data while making it easier to exercise their privacy rights through GDPR.
