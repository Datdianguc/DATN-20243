def fuzzy_inference(spo2, hr):
    # Phân loại SpO2
    if spo2 >= 95:
        spo2_level = "normal"
    elif 91 <= spo2 < 95:
        spo2_level = "mild"
    elif 86 <= spo2 < 91:
        spo2_level = "moderate"
    else:
        spo2_level = "severe"

    # Phân loại HR
    if hr < 60:
        hr_level = "bradycardia"
    elif hr > 100:
        hr_level = "tachycardia"
    else:
        hr_level = "normal"

    # Tập luật fuzzy
    if spo2_level == "normal" and hr_level in ["normal", "bradycardia"]:
        return "Normal"
    elif spo2_level == "normal" and hr_level == "tachycardia":
        return "Mild Hypoxemia"
    elif spo2_level == "mild":
        return "Mild Hypoxemia"
    elif spo2_level == "moderate":
        return "Moderate Hypoxemia"
    elif spo2_level == "severe":
        return "Severe Hypoxemia"
    else:
        return "Unknown"
