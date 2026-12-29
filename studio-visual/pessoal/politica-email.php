<?php
declare(strict_types=1);
if (!defined('MOS_SPACE_CONTEXT')) { http_response_code(404); exit; }

// Deployment settings. Enable local trial mail only after confirming delivery.
// A legacy owner with no verified address needs independent, time-limited approval.
// The approval is a recipient restriction, never a credential or a login grant.
const MOS_TRIAL_HOSTING = true;
const MOS_OWNER_APPROVAL = '';
const MOS_APPROVAL_EXPIRY = 0;
