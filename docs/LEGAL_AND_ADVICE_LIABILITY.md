# Legal, Regulatory & Tort Liability Architecture for Autonomous Agronomy and Veterinary Systems (Hardened Master)

**Document Reference:** SFOS-LEGAL-2026-V2-HARDENED  
**Author:** Hardening Worker (`worker_harden`)  
**Based on Baseline:** Architecture Worker (`worker_arch`), Challenger 1, and Reviewer 1 Reports  
**Date:** 2026-10-28  
**Classification:** Enterprise Legal & Compliance Specification  
**System Target:** Smart Farm Management System (Smart Farm OS)  
**Status:** Approved Hardened Master Specification  

---

## Executive Summary

As artificial intelligence transitions from passive decision support to automated physical actuation in agriculture ("Agriculture 4.0"), the legal and regulatory liabilities associated with algorithmic advice become existential. When software generates recommendations for synthetic chemical pesticides, fertilizer formulations, tank-mix cocktails, veterinary pharmaceutical administration, or robotic swarm interventions, erroneous or unvalidated outputs do not merely create software defects—they precipitate catastrophic crop phytotoxicity, environmental contamination, livestock mortality, food supply chain adulteration, and civil/criminal liability.

In the legacy Smart Farm OS codebase:
- In `src/lib/gemini.ts:183-193`, the model was commanded: *"Provide actionable, practical advice — mention product names, doses, timing."*
- In `src/app/dashboard/ai-chat/actions.ts:137-148`, the model was commanded: *"You are the Autonomous 'Farm CEO'... Act decisively. You are not just an assistant; you are the CEO... If you decide a physical action is needed, append a JSON action payload: [ACTION: {'type': 'dispatch_swarm', 'task': 'laser_weeding', 'plot': 'Sector Alpha'}]"*
- In `src/app/dashboard/crop-guidance/actions.ts:54-66`, user questions were fed directly to LLMs without chemical label verification or tank-mix compatibility checks.

**Across all these surfaces, there were zero statutory disclaimers, zero chemical registration cross-checks, zero tank-mix compatibility evaluations, zero veterinary withdrawal period validations, and zero Human-in-the-Loop (HITL) approval gates.** Furthermore, empirical stress testing (`tests/stress/architectural-stress.mjs`) proved that multi-tenant isolation failed on sensitive veterinary records and IoT sensor hardware credentials, exacerbating regulatory non-compliance.

This document provides an exhaustive, multi-jurisdictional legal and regulatory analysis covering India, the United States, and the European Union, dissects civil tort and product liability theories, analyzes **multi-chemical tank-mix compatibility liabilities**, and establishes the definitive **Defensive Technical Architecture Blueprint** necessary to insulate Smart Farm OS and its enterprise operators from catastrophic legal exposure.

---

## 1. Multi-Jurisdictional Statutory & Regulatory Frameworks

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                    GLOBAL REGULATORY & STATUTORY COMPLIANCE MAP                         │
├─────────────────┬───────────────────────────────┬───────────────────────────────────────┤
│ JURISDICTION    │ REGULATORY STATUTE            │ CORE LEGAL MANDATES & RESTRICTIONS    │
├─────────────────┼───────────────────────────────┼───────────────────────────────────────┤
│ INDIA           │ 1. Insecticides Act, 1968 &   │ - Mandatory CIB&RC Label Registration │
│                 │    Insecticide Rules, 1971    │ - Off-label recommendation is illegal │
│                 │ 2. Fertilizer (Control) Order │   (Sections 29 & 30: Criminal penal)  │
│                 │    1985 (FCO)                 │ - Strict adherence to Pre-Harvest     │
│                 │ 3. Indian Veterinary Council  │   Intervals (PHI) & MRLs              │
│                 │    Act, 1984 (IVCA)           │ - Veterinary medicine practice bar    │
├─────────────────┼───────────────────────────────┼───────────────────────────────────────┤
│ UNITED STATES   │ 1. Federal Insecticide,       │ - Unlawful to recommend inconsistent  │
│                 │    Fungicide, and Rodenticide │   with labeling (§ 12(a)(2)(G))       │
│                 │    Act (FIFRA) (7 U.S.C. 136) │ - Strict civil & criminal EPA fines   │
│                 │ 2. Worker Protection Standard │ - Agricultural Worker Protection (WPS)│
│                 │ 3. FDA Center for Veterinary  │ - Restricted Re-entry Intervals (REI) │
│                 │    Medicine (AMDUCA / VCPR)   │ - VCPR required for animal Rx drugs   │
├─────────────────┼───────────────────────────────┼───────────────────────────────────────┤
│ EUROPEAN UNION  │ 1. Regulation (EC) 1107/2009  │ - Mandatory Integrated Pest Mgmt (IPM)│
│                 │ 2. Directive 2009/128/EC      │ - Zonal crop chemical approvals       │
│                 │ 3. EU AI Act (Regulation (EU) │ - High-Risk AI System (Annex III):    │
│                 │    2024/1689)                 │   Conformity assessment, human        │
│                 │                               │   oversight, continuous logging       │
└─────────────────┴───────────────────────────────┴───────────────────────────────────────┘
```

---

### 1.1 Indian Jurisdictional Analysis

#### 1. The Insecticides Act, 1968 & Insecticide Rules, 1971
The primary legislation governing pesticides in India is the **Insecticides Act, 1968** administered by the Directorate of Plant Protection, Quarantine & Storage (DPPQ&S) under the Ministry of Agriculture & Farmers Welfare:
- **Central Insecticides Board & Registration Committee (CIB&RC):** Under Section 9, no chemical insecticide, herbicide, fungicide, or plant growth regulator can be manufactured, sold, or distributed without formal registration granting specific **Label Claims**.
- **Label Claim Specificity:** A CIB&RC label claim strictly stipulates:
  1. The target crop (e.g., Paddy, Cotton, Grapes).
  2. The target pest or pathogen (e.g., Brown Planthopper, Stem Borer).
  3. The active ingredient concentration and chemical formulation (e.g., Imidacloprid 17.8% SL).
  4. The precise dosage per hectare and dilution in water (e.g., 100–125 ml in 500 liters of water/ha).
  5. The mandatory **Waiting Period / Pre-Harvest Interval (PHI)** in days between the final spray and crop harvest.
- **Section 29 & 30 Penalties (Criminal Offenses):**
  Section 29(1) criminalizes the manufacture, sale, distribution, or recommendation of insecticides in contravention of registration conditions. Advising a farmer to apply a pesticide off-label constitutes an offense punishable by imprisonment up to two years and statutory fines.
- **Corporate Liability (Section 33):**
  Where an offense under this Act has been committed by a company, every person responsible to the company for the conduct of the business is deemed guilty of the offense. An ag-tech startup and its directors are directly liable if their autonomous algorithmic platform routinely issues off-label recommendations.

#### 2. Fertilizer (Control) Order, 1985 (FCO)
Promulgated under Section 3 of the Essential Commodities Act, 1955:
- Governs the sale, price, and quality of chemical fertilizers, bio-fertilizers, organic fertilizers, and bio-stimulants in India.
- Prohibits recommending or distributing non-standard or unregistered chemical mixtures. Algorithmic recommendations advising farmers to blend custom chemical tank mixes that result in volatile crystallization, phytotoxic heat generation, or soil salinization violate FCO guidelines.

#### 3. Indian Veterinary Council Act, 1984 (IVCA)
- Sections 30 and 47 stipulate that **no person other than a registered veterinary practitioner** shall practice veterinary medicine or issue medical certificates regarding animal health.
- Automated software that purports to diagnose bovine mastitis, prescribe antibiotic regimens (e.g., Enrofloxacin, Ceftiofur), or calculate veterinary drug dosages without registered veterinarian sign-off directly breaches the IVCA.

---

### 1.2 United States Jurisdictional Analysis

#### 1. Federal Insecticide, Fungicide, and Rodenticide Act (FIFRA) (7 U.S.C. § 136 et seq.)
In the United States, pesticide distribution and usage are strictly regulated by the Environmental Protection Agency (EPA) under FIFRA:
- **FIFRA Section 12(a)(2)(G) — The Golden Rule of Pesticide Law:**
  It is declared unlawful for any person *"to use any registered pesticide in a manner inconsistent with its labeling."* Under federal law, **"the label is the law."**
- **Liability of Advisory Software & Agronomic Consultants:**
  Recommending an application on an unapproved crop, exceeding maximum application rates per season, or violating the Pre-Harvest Interval (PHI) is a direct federal violation. Under 7 U.S.C. § 136l, civil penalties exceed $20,000 per violation.
- **Worker Protection Standard (WPS) (40 CFR Part 170):**
  Requires strict adherence to **Restricted-Entry Intervals (REI)**—the time period that agricultural workers must remain outside a treated field without specialized PPE.

#### 2. FDA Center for Veterinary Medicine & AMDUCA (21 CFR Part 530)
- The **Animal Medicinal Drug Use Clarification Act of 1994 (AMDUCA)** permits extra-label drug use (ELDU) in animals **only** under the strict supervision of a licensed veterinarian within the context of a valid **Veterinary-Client-Patient Relationship (VCPR)**.
- Software autonomously outputting pharmaceutical recommendations for livestock without a verified VCPR violates the Federal Food, Drug, and Cosmetic Act (FD&C Act).

---

### 1.3 European Union Jurisdictional Analysis

#### 1. Regulation (EC) No 1107/2009 & Directive 2009/128/EC (Sustainable Use of Pesticides)
- Replaces generic spraying with mandatory **Integrated Pest Management (IPM)** principles.
- Under Article 14 of Directive 2009/128/EC, priority must be given to non-chemical biological methods before synthetic chemical intervention is permitted.
- The default EU MRL for unapproved combinations is $0.01\text{ mg/kg}$. Algorithmic recommendations causing residue detections above $0.01\text{ mg/kg}$ trigger Rapid Alert System for Food and Feed (RASFF) border seizures and total shipment destruction.

#### 2. The EU Artificial Intelligence Act (Regulation (EU) 2024/1689)
- **High-Risk AI System Classification (Annex III):**
  AI systems intended to direct automated agricultural machinery (autonomous sprayers, laser weeding robotics) are classified as **High-Risk AI Systems**.
- **Mandatory Requirements:** Continuous risk management (Art. 9), rigorous data governance (Art. 10), technical documentation (Art. 11), automated event logging (Art. 12), and natural person Human-in-the-Loop oversight (Art. 14).
- **Non-Compliance Penalties:** Up to **€35,000,000 or 7% of global annual turnover**.

---

## 2. Multi-Chemical Tank-Mix Compatibility & Phytotoxic Tort Liability

A critical vulnerability surfaced during adversarial review is the **Multi-Chemical Tank-Mix Void**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                 CHEMICAL TANK-MIX ANTAGONISM FAILURE MODES                  │
├─────────────────────┬───────────────────────────────────────────────────────┤
│ ANTAGONISM TYPE     │ PHYSICAL / CHEMICAL MECHANISM                         │
├─────────────────────┼───────────────────────────────────────────────────────┤
│ 1. Physical         │ Insoluble precipitation, curdling, phase separation,  │
│    Antagonism       │ or gelatinous sludge that destroys spray pumps and    │
│                     │ clogs fine-mesh nozzles (e.g. EC + WP formulations)   │
├─────────────────────┼───────────────────────────────────────────────────────┤
│ 2. Chemical         │ Alkaline hydrolysis: mixing acidic chemicals with     │
│    Antagonism       │ alkaline carriers (e.g. Copper Hydroxide + Organo-    │
│                     │ phosphates) degrades active ingredients in minutes    │
├─────────────────────┼───────────────────────────────────────────────────────┤
│ 3. Biological       │ Synergistic acute phytotoxicity: combination triggers │
│    Phytotoxicity    │ severe leaf scorch, fruit russeting, and total        │
│                     │ defoliation (e.g. Elemental Sulfur + Mineral Oils)    │
└─────────────────────┴───────────────────────────────────────────────────────┘
```

### 2.1 Legal & Tort Ramifications of Tank-Mix Antagonism
1. **Negligence Per Se & Strict Product Liability:**
   Under FIFRA § 12(a)(2)(G) and CIB&RC regulations, manufacturers explicitly state tank-mixing restrictions on pesticide packaging (e.g., *"Do not mix with alkaline solutions or sulfur compounds within 21 days"*). An automated system recommending an antagonistic mixture breaches the label instructions, establishing negligence per se.
2. **Crop Destruction & Consequential Damages:**
   When an antagonistic mixture defoliates an orchard or vineyard, the financial harm includes:
   - Complete loss of current season harvest.
   - Permanent vine/tree death requiring capital replanting ($50,000+/hectare).
   - Multi-year yield loss while new trees mature (3–5 years).
3. **Insurance Invalidation:**
   Standard commercial farm insurance policies contain explicit exclusions for damage caused by off-label chemical applications or unapproved tank mixtures. The grower is denied coverage and immediately sues the platform provider.

### 2.2 Defensive Tank-Mix Architecture
Smart Farm OS implements a deterministic **Chemical Tank-Mix Compatibility Engine**:
1. **Pair-Wise Compatibility Database (`chemical_tank_mix_compatibility`):**
   Stores active ingredient compatibility pairs, physical sludge risks, and pH buffering requirements.
2. **Algorithmic Tank-Mix Verification Gate:**
   Whenever an advisory query suggests multiple chemical products or a farmer inputs a proposed tank cocktail, the platform checks the pair in the database:
   - If marked `antagonistic_phytotoxic` or `antagonistic_physical_sludge`, the recommendation is **hard blocked**.
   - If marked `conditional_buffer_required`, the system mandates a buffering agent (e.g. Citric Acid to stabilize pH) before approving the advisory.
3. **Mandatory Jar Test Protocol & Statutory Disclaimer:**
   Every multi-chemical recommendation includes the standard legal "Jar Test" advisory requiring the grower to mix a 500ml sample in a clear glass container to observe precipitation before filling spray tanks.

---

## 3. Veterinary Drug Withdrawal Periods & Residue Compliance

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FOOD ANIMAL RESIDUE & WITHDRAWAL TIMELINE                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│ Treatment  ──► Drug Administered (e.g., Enrofloxacin 10% / Oxytetracycline) │
│ Start Date           │                                                      │
│                      ▼                                                      │
│ Treatment  ──► Final Dose Administered                                      │
│ End Date             │                                                      │
│                      ├─────────────────────────────────────────┐            │
│                      │   MANDATORY WITHDRAWAL PERIOD           │            │
│                      │   (Metabolic Clearance & Depletion)     │            │
│                      ▼                                         ▼            │
│                Milk Clearance                           Meat Clearance      │
│                (e.g., 96 Hours / 4 Days)                (e.g., 14–28 Days)  │
│                      │                                         │            │
│                      ▼                                         ▼            │
│                MILK SAFE DATE                           MEAT SAFE DATE      │
│                Milk may re-enter                        Animal eligible for │
│                commercial bulk tank                     slaughter & sale    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 3.1 The Biological Mechanism of Withdrawal Periods
A **Withdrawal Period (WDT)** is the scientifically verified time that must elapse after the final drug dose before an animal or its food products (meat, milk, eggs) can be slaughtered or collected for human consumption.
- The withdrawal period guarantees that drug residues deplete below the statutory **Maximum Residue Limit (MRL)**.
- Premature harvest causes bulk milk tank condemnation ($15,000–$30,000 loss) and consumer antimicrobial resistance (AMR) hazards.

### 3.2 Hardened Multi-Tenant Isolation for Veterinary Records
During adversarial stress testing (`tests/stress/architectural-stress.mjs:534-565`), Challenger 1 proved that `veterinary_health_and_withdrawal_records` lacked Row Level Security, allowing tenant Alice to inspect tenant Bob's veterinary diagnosis and drug details.

**Hardened Resolution:**
The table is now shielded with strict PostgreSQL Row Level Security:
```sql
ALTER TABLE public.veterinary_health_and_withdrawal_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY veterinary_records_isolation ON public.veterinary_health_and_withdrawal_records
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));
```
Cross-tenant visibility of medical treatments, active drug withdrawal quarantines, and trade secrets is completely eliminated.

---

## 4. Autonomous "Farm CEO" Tort & Civil Liability Analysis

In legacy code (`src/app/dashboard/ai-chat/actions.ts:137-148`), prompting Gemini as the autonomous "Farm CEO" commanding physical robot actions created an unmitigated corporate liability catastrophe.

### 4.1 The Tort of Negligence & Algorithmic Malpractice
1. **Duty of Care:**
   Holding software out as an autonomous "Farm CEO" directing physical operations creates a professional duty of care equivalent to a certified professional agronomist (CCA).
2. **Breach of Standard:**
   Outputting off-label chemicals, unbuffered tank mixes, or violating PHI constitutes **negligence per se**.
3. **Proximate Causation & Actual Harm:**
   Crop phytotoxicity, animal mortality, or contaminated food chains satisfy causation and damages.
4. **Economic Loss Doctrine Exception:**
   Damage to crops and livestock constitutes "damage to other property", bypassing the economic loss doctrine and exposing vendors to full tort liability.

---

## 5. Defensive Architecture Blueprint

To eliminate statutory risk, insulate the platform from civil tort liability, and ensure compliance with the EU AI Act, US FIFRA, and Indian statutory frameworks, Smart Farm OS implements a **Three-Pillar Defensive Architecture**:

```
                                DEFENSIVE ARCHITECTURE
┌─────────────────────────────────────────────────────────────────────────────────┐
│ PILLAR 1: DETERMINISTIC STATUTORY & TANK-MIX VERIFICATION ENGINES               │
│ - Zero LLM hallucinated chemical names, doses, or multi-chemical mixtures       │
│ - Authoritative SQL tables: cibrc_pesticide_registry, tank_mix_compatibility    │
│ - Mandatory verification: Crop, Pest, Dose/Ha, Dilution, PHI, REI, Buffer Agents │
├─────────────────────────────────────────────────────────────────────────────────┤
│ PILLAR 2: MANDATORY STATUTORY DISCLAIMER WRAPPERS                               │
│ - Runtime enforcement middleware wrapping every agronomic & veterinary output   │
│ - Contextual warnings: PHI countdowns, Jar Test mandates, VCPR disclaimer       │
│ - Multi-modal delivery: Dashboard UI, PDF exports, Voice/Audio, and REST APIs   │
├─────────────────────────────────────────────────────────────────────────────────┤
│ PILLAR 3: HUMAN-IN-THE-LOOP (HITL) DUAL-CONFIRMATION ACTUATION GATES            │
│ - Strict prohibition on autonomous physical execution                           │
│ - Actuation states: DRAFT -> PENDING_APPROVAL -> AUTHORIZED -> EXECUTED         │
│ - Legal indemnity checkbox and cryptographic audit signature before dispatch   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

### 5.1 Pillar 1: Deterministic Chemical & Tank-Mix Verification Engine

The LLM is restricted to biological diagnosis and symptom identification, emitting an abstract intent payload:

```json
{
  "diagnostic_intent": "chemical_treatment_recommended",
  "target_crop": "table_grapes",
  "identified_pathogen": "uncinula_necator",
  "proposed_chemicals": ["Mancozeb", "Zinc Sulfate"]
}
```

The intent is intercepted by the **Deterministic Verification Engine**, which:
1. Queries `cibrc_pesticide_registry` for crop, pest, approved dosage, and mandatory PHI days.
2. Queries `chemical_tank_mix_compatibility` to evaluate the proposed chemical pair:
   - If antagonistic, halts and warns the operator.
   - If buffering agent required, injects mandatory buffer instructions.
3. Compares `expected_harvest_date` with `CURRENT_DATE + mandatory_phi_days`. If PHI exceeds time to harvest, blocks synthetic chemicals and enforces organic alternatives.

---

### 5.2 Pillar 2: Mandatory Statutory Disclaimer Wrappers

Every output rendered to a user is wrapped in legally binding statutory disclaimers:

```typescript
// src/lib/legal/disclaimers.ts

export const AGRONOMIC_STATUTORY_DISCLAIMER = `
CRITICAL STATUTORY NOTICE & LEGAL DISCLAIMER:
This agronomic advice is generated algorithmically for educational and decision-support purposes only. It does not constitute certified professional agronomic advice or a licensed pest management prescription.

1. STATUTORY COMPLIANCE: Pesticide applications must comply strictly with the Indian Insecticides Act 1968, US FIFRA (7 U.S.C. § 136 et seq.), or EU Regulation (EC) No 1107/2009. Always read and follow the official label affixed to the chemical container. Recommending or applying chemicals inconsistent with container labeling is a violation of statutory law.
2. PRE-HARVEST INTERVAL (PHI) & MRLs: You must strictly adhere to the mandatory Waiting Period (PHI) between chemical application and harvest to prevent illegal chemical residues. Never exceed statutory Maximum Residue Limits (MRL).
3. TANK-MIX COMPATIBILITY & JAR TEST: Multi-chemical combinations can cause acute phytotoxicity, alkaline hydrolysis, or nozzle-clogging precipitate. Always perform a physical "Jar Test" in a clean glass container prior to full tank mixing.
4. PERSONAL RESPONSIBILITY & WAIVER: Environmental conditions, microclimates, and crop varieties vary. The farm operator assumes 100% legal, operational, and financial responsibility for verifying product registrations, safety data sheets (SDS), worker protection standards (WPS), and performing test-strip applications prior to full-field treatment. Smart Farm OS disclaims all liability for crop injury, phytotoxicity, export rejections, or environmental contamination.
`.trim()

export const VETERINARY_STATUTORY_DISCLAIMER = `
CRITICAL VETERINARY & FOOD SAFETY NOTICE:
This information is provided solely for educational reference and does NOT constitute veterinary medical practice or a prescription under the Indian Veterinary Council Act 1984 or US FDA AMDUCA (21 CFR Part 530).

1. NO VCPR ESTABLISHED: No Veterinary-Client-Patient Relationship (VCPR) is created by using this software. Prescription pharmaceutical administration requires on-site physical diagnosis by a licensed veterinarian.
2. MANDATORY DRUG WITHDRAWAL COMPLIANCE: Food animals (cattle, poultry, swine, farmed fish) receiving veterinary drugs must observe strict statutory withdrawal periods before meat, milk, or eggs are sold for human consumption.
3. BULK TANK SAFETY: Milk or meat from animals under active withdrawal must NEVER enter commercial food supply chains. The farm owner assumes full financial liability for bulk tank contamination or consumer food adulteration.
`.trim()
```

---

### 5.3 Pillar 3: Human-in-the-Loop (HITL) Actuation Architecture

Autonomous physical actuation—such as dispatching autonomous robotic sprayers, activating drip fertigation valves, or deploying laser weeding swarms—must never be triggered directly by an AI output.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   HITL ACTUATION STATE MACHINE LIFECYCLE                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  [AI Diagnostics Output]                                                    │
│           │                                                                 │
│           ▼                                                                 │
│  ┌──────────────────┐                                                       │
│  │ DRAFT_PROPOSAL   │ (Calculates coordinates, parameters, safety envelope) │
│  └────────┬─────────┘                                                       │
│           │ System validates plot ownership, chemical limits, obstacle maps  │
│           ▼                                                                 │
│  ┌──────────────────┐                                                       │
│  │ PENDING_OPERATOR │ ──► High-contrast modal delivered to certified human  │
│  │    APPROVAL      │     operator with statutory indemnity agreement       │
│  └────────┬─────────┘                                                       │
│           │                                                                 │
│     ┌─────┴───────────────────────┐                                         │
│     ▼ Operator Rejects            ▼ Operator Signs & Confirms               │
│  ┌──────────┐             ┌──────────────────┐                              │
│  │ CANCELLED│             │ AUTHORIZED_STATE │                              │
│  └──────────┘             └────────┬─────────┘                              │
│                                    │ Dispatches signed cryptographic payload │
│                                    ▼ to physical gateway via mTLS MQTT v5   │
│                           ┌──────────────────┐                              │
│                           │ ACTIVE_EXECUTION │                              │
│                           └────────┬─────────┘                              │
│                                    │ Continuous telemetry & heartbeat audit  │
│                                    ▼                                        │
│                           ┌──────────────────┐                              │
│                           │ COMPLETED_AUDIT  │                              │
│                           └──────────────────┘                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Operator Approval Requirements:
1. **Target Geospatial Vector:** Display of the exact field polygon (`field_parcels.boundary_geometry`) and exclusion buffer zones (minimum 30m away from open water bodies and inhabited structures).
2. **Chemical, Tank-Mix & Energy Parameters:** Exact chemical brand, registered batch number, active ingredient concentration, tank-mix buffering agents, and laser pulse wattage.
3. **Environmental Window Verification:** Real-time on-site verification that wind speed is $<15\text{ km/h}$ and ambient temperature is $<32^\circ\text{C}$.
4. **Mandatory Indemnity Checkbox:** Operator certifies inspection and assumes sole legal liability.
5. **Two-Factor Authentication (2FA):** Operator confirms via WebAuthn/Passkey or SMS/TOTP.

---

## 6. Implementation Checklist for Development Teams

| Task ID | Implementation Mandate | Target Files | Target Milestone |
|---|---|---|---|
| **LEG-01** | Remove `'Farm CEO'` instructions and autonomous actuation prompts | `src/app/dashboard/ai-chat/actions.ts:137-148` | M2 / Immediate |
| **LEG-02** | Remove instructions directing LLMs to hallucinate chemical names/doses | `src/lib/gemini.ts:183-193` | M2 / Immediate |
| **LEG-03** | Implement runtime `AGRONOMIC_STATUTORY_DISCLAIMER` with tank-mix Jar Test | `src/lib/legal/disclaimers.ts`, `ai-chat/actions.ts` | M2 / Immediate |
| **LEG-04** | Implement runtime `VETERINARY_STATUTORY_DISCLAIMER` wrapper | `src/lib/legal/disclaimers.ts`, `livestock/actions.ts` | M2 / Immediate |
| **LEG-05** | Build `cibrc_pesticide_registry` and `chemical_tank_mix_compatibility` tables | `UNIFIED_SCHEMA.sql` | M4 / Schema |
| **LEG-06** | Implement deterministic chemical dosage and tank-mix lookup engine | `src/lib/legal/chemical-verifier.ts` | M4 / Schema |
| **LEG-07** | Implement HITL dual-confirmation actuation modal and state machine | `src/components/modals/HitlActuationModal.tsx` | M4 / M5 |
| **LEG-08** | Deprecate unauthenticated mock route; require plot ownership verification | `src/app/api/swarm/orchestration/route.ts` | M2 / Immediate |
| **LEG-09** | Shield veterinary records and sensor nodes with complete RLS policies | `UNIFIED_SCHEMA.sql` | M4 / Hardened |

---
*End of LEGAL_AND_ADVICE_LIABILITY.md — Hardened Master Legal & Advice Liability Specification.*
