<?php
declare(strict_types=1);
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }

// Deployment settings. Enable local trial mail only after confirming delivery.
// A legacy owner with no verified address needs independent, time-limited approval.
// The approval is a recipient restriction, never a credential or a login grant.
const MOS_TRIAL_HOSTING = false;
const MOS_OWNER_APPROVAL = '663eef4bcd2b2f34baa1204c30f3e41df380fe48da067fa1c3236873b9a75e6d';
const MOS_APPROVAL_EXPIRY = 1798664400;
