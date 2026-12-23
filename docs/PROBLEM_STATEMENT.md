# ReLoop – Approved Problem Statement

**Project:** ReLoop – Community Reuse and Donation Platform  
**Team:** Doomforge (The Apollo University)  
**Version:** v2.0  

## Problem Statement

Every semester, hostel students leave behind usable items—such as textbooks, stationery, clothes, and room essentials—when moving out, while incoming students spend additional money purchasing the same essentials.

Students currently depend on informal WhatsApp groups and personal contacts to donate or sell reusable items. However, these methods create several problems:

1. **Buried Listings:** Item listings get buried in active chat history.
2. **Conflicting Claims:** Multiple students may attempt to claim the same item simultaneously.
3. **Unclear Availability:** Item availability is difficult to track in real time.
4. **Coordination Overhead:** Pickup and handover coordination becomes confusing.
5. **No Centralization:** There is no centralized platform to manage exchanges.
6. **Unnecessary Spending:** Students purchase new items that are already available within their community.

## Solution

ReLoop addresses these challenges by providing a structured, containerized web marketplace supporting:
- Free donations (`DONATE`) and fixed-price sales (`SELL`).
- Search and category/type filtering.
- Safe request and reservation management backed by PostgreSQL transactions and row-level locking.
- Private participant chat and two-party exchange completion tracking.
- Automated DevOps pipelines, health checks, logging, and rollback recovery.
