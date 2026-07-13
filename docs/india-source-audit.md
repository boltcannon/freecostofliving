# India Source Audit

Reviewed on 2026-07-13 for Mumbai, Bengaluru, and Delhi.

## Accepted now

### Bengaluru Metro Rail Corporation Limited
- Publisher: Bangalore Metro Rail Corporation Limited
- URL: `https://english.bmrc.co.in/fare-rules/`
- Categories: local transport
- Retrieval method: manual HTML snapshot review plus deterministic parser work
- Rights status: public official website with visible policy and terms links; still keep attribution and editorial caution
- Known limitation: the fare-rules page is Kannada-first on the English host, so numeric extraction is safer than claiming full English semantic precision

## Deferred or rejected for automated ingestion

### Delhi Metro Rail Corporation
- Publisher: Delhi Metro Rail Corporation
- URL: `https://www.delhimetrorail.com/`
- Categories: local transport
- Retrieval method tested: direct HTTP fetch
- Status: deferred
- Reason: the accessible route surface in this environment resolved to a generic page without a stable fare payload, so no deterministic parser was committed yet

### Mumbai Metro One
- Publisher: Mumbai Metro One Pvt. Ltd.
- URL: `https://www.mumbaimetroone.com/`
- Categories: local transport
- Retrieval method tested: direct HTTP fetch and curl fallback
- Status: deferred
- Reason: repeated TLS / connection-close failures prevented a trustworthy raw snapshot in this environment

### Property portals, Numbeo, CostOfLivingIndia, and similar proprietary datasets
- Status: rejected
- Reason: usage rights, provenance, and repeatability do not meet the ingestion standard for this project

## Not yet implemented

### Electricity, water, broadband, and salary sources
- Status: research backlog
- Reason: multiple city-specific providers and tariff structures need a separate legal and semantic review before they are safe to normalize into public city totals
