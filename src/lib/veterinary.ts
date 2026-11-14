/**
 * Veterinary Pharmacology & Mandatory Drug Withdrawal Quarantine Engine
 * Compliant with FSSAI (Food Safety and Standards Authority of India)
 * and US FDA Center for Veterinary Medicine (CVM) food safety mandates.
 */

export interface VeterinaryDrug {
  id: string
  tradeName: string
  activeCompound: string
  classification: "antibiotic" | "anthelminthic" | "anti_inflammatory" | "corticosteroid"
  defaultWithdrawalDays: number
  withdrawalMilkDays: number
  withdrawalMeatDays: number
  statutoryWarning: string
}

export const VETERINARY_DRUGS: Record<string, VeterinaryDrug> = {
  oxytetracycline: {
    id: "oxytetracycline",
    tradeName: "Terramycin / Oxy-LA (Oxytetracycline 200mg/ml)",
    activeCompound: "Oxytetracycline",
    classification: "antibiotic",
    defaultWithdrawalDays: 5,
    withdrawalMilkDays: 5,
    withdrawalMeatDays: 28,
    statutoryWarning: "Strict 120-hour milk withdrawal. Residues in human dairy cause microbial resistance and severe hypersensitivity.",
  },
  enrofloxacin: {
    id: "enrofloxacin",
    tradeName: "Baytril / Floxidin (Enrofloxacin 100mg/ml)",
    activeCompound: "Enrofloxacin",
    classification: "antibiotic",
    defaultWithdrawalDays: 7,
    withdrawalMilkDays: 7,
    withdrawalMeatDays: 14,
    statutoryWarning: "Fluoroquinolone antimicrobial. Zero tolerance for bulk milk tank contamination under FSSAI Gazette Order.",
  },
  amoxicillin: {
    id: "amoxicillin",
    tradeName: "Amoxil / Moxikind (Amoxicillin Sodium)",
    activeCompound: "Amoxicillin Trihydrate",
    classification: "antibiotic",
    defaultWithdrawalDays: 3,
    withdrawalMilkDays: 3,
    withdrawalMeatDays: 10,
    statutoryWarning: "Beta-lactam antibiotic. 72-hour milk withholding mandatory to prevent cheese starter failure and allergic anaphylaxis.",
  },
  ivermectin: {
    id: "ivermectin",
    tradeName: "Neomec / Ivomec 1% Injection",
    activeCompound: "Ivermectin",
    classification: "anthelminthic",
    defaultWithdrawalDays: 28,
    withdrawalMilkDays: 28,
    withdrawalMeatDays: 28,
    statutoryWarning: "PROHIBITED in lactating dairy cattle producing milk for human consumption. 28-day meat withholding required.",
  },
}

export interface QuarantineStatus {
  isQuarantined: boolean
  daysRemaining: number
  hoursRemaining: number
  quarantineUntil: string
  foodSafetyLabel: "SAFE FOR COMMERCIAL SALE" | "QUARANTINED - NON-CONSUMABLE"
  legalNotice: string
}

export function evaluateQuarantine(treatmentDateStr: string, withdrawalDays: number): QuarantineStatus {
  const treatDate = new Date(treatmentDateStr)
  const quarantineDate = new Date(treatDate)
  quarantineDate.setDate(quarantineDate.getDate() + withdrawalDays)

  const now = new Date()
  const diffMs = quarantineDate.getTime() - now.getTime()
  const isQuarantined = diffMs > 0

  const hoursRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60)))
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))

  return {
    isQuarantined,
    daysRemaining,
    hoursRemaining,
    quarantineUntil: quarantineDate.toISOString().split("T")[0],
    foodSafetyLabel: isQuarantined
      ? "QUARANTINED - NON-CONSUMABLE"
      : "SAFE FOR COMMERCIAL SALE",
    legalNotice: isQuarantined
      ? "MANDATORY STATUTORY QUARANTINE: Milk and meat products from this animal are strictly prohibited from entering human food supply chains for " + daysRemaining + " more days (" + hoursRemaining + " hours) under Food Safety Regulations."
      : "Withdrawal period complete. Normal commercial milk and meat processing permitted.",
  }
}
