def fuzzy_inference(spo2, hr):
    # Special case: If HR is 0 but SpO2 is valid, it's severe
    if hr == 0 and 0 < spo2 <= 100:
        return "Severe Hypoxemia"
    # Handle other invalid values
    if spo2 == 0 or spo2 > 100 or hr < 0:
        return "Unknown"
    
    # SpO2 classification
    if spo2 >= 95 and spo2 <= 100:
        spo2_level = "normal"
    elif 91 <= spo2 < 95:
        spo2_level = "mild"
    elif 86 <= spo2 < 91:
        spo2_level = "moderate"
    else:
        spo2_level = "severe"

    # Heart Rate classification
    if 60 <= hr <= 100:
        hr_level = "normal"
    elif hr < 60:
        hr_level = "bradycardia"
    elif hr > 100:
        hr_level = "tachycardia"
    else:
        return "Unknown"

    # Fuzzy logic rules
    if spo2_level == "normal" and hr_level == "normal":
        return "Normal"
    elif spo2_level == "normal" and hr_level != "normal":
        return "Mild Hypoxemia"
    elif spo2_level == "mild":
        return "Mild Hypoxemia"
    elif spo2_level == "moderate":
        return "Moderate Hypoxemia"
    elif spo2_level == "severe":
        return "Severe Hypoxemia"
    else:
        return "Unknown"
