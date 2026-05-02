# Live Lockdown

Default posture: deny.

Denied capabilities:
- shell
- arbitrary http
- direct filesystem writes outside temp/logs
- raw exchange api access
- secret reads

Live trading remains disabled unless `ENABLE_LIVE_TRADING=true` is set explicitly and operator approval has been granted.
