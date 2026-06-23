import os
import time
import random
import math
import requests

api_URL = os.getenv("Add API URL here ", "http://127.0.0.1:8000")
dev_ID = os.getenv("Add DEVICE ID here", "rematter-poc-001")

def clamp(x, lo, hi):
    return max(lo, min(hi, x))

def main():
    #Note to self This is gonna be the start conditions
    hot = 25.0
    cold = 25.0
    battery = 4.15
    t0 = time.time()
#Note to self: check over numbers again carefully
    while True:
        # 0.5–2.0s interval
        dt = random.uniform(0.5, 2.0)
        time.sleep(dt)

        elapsed = time.time() - t0

        #Note to self: heater ramps up then stabilizes
        heater_pwm = clamp(0.2 + 0.6 * (1 - math.exp(-elapsed / 30.0)) + random.uniform(-0.05, 0.05), 0, 1)

        # Note to self: fan responds to hot temp
        fan_pwm = clamp((hot - 120.0) / 80.0 + random.uniform(-0.05, 0.05), 0, 1)

        #Note to self: dynamics: hot rises with heater, falls with fan
        hot += (heater_pwm * 4.0 - fan_pwm * 2.5 + random.uniform(-0.4, 0.4))
        hot = clamp(hot, 20, 210)

        # cold is slower and lower
        cold += (fan_pwm * 0.8 + random.uniform(-0.2, 0.2))
        cold = clamp(cold, 20, 80)

        delta_t = max(0.0, hot - cold)

        #Note to self: TEG behavior correlated with deltaT (I hope this works)
        teg_v = clamp(0.02 * delta_t + random.uniform(-0.1, 0.1), 0, 6)
        teg_a = clamp(0.004 * delta_t + random.uniform(-0.05, 0.05), 0, 2)
        teg_w = clamp(teg_v * teg_a + random.uniform(-0.1, 0.1), 0, 20)

        #Note to self: battery drift
        battery -= random.uniform(0.0001, 0.0015)
        battery = clamp(battery, 3.3, 4.2)

        status = "RUNNING"
        fault = None

        # Note to self: This is rare fault
        if random.random() < 0.005:
            status = "FAULT"
            fault = random.choice(["OVERHEAT", "SENSOR_FAIL", "FAN_STALL"])
	#Note to self: Sending this as payload
        payload = {
            "device_id": dev_ID,
            "ts": int(time.time()),
            "hot_c": round(hot, 1),
            "cold_c": round(cold, 1),
            "delta_t": round(delta_t, 1),
            "teg_v": round(teg_v, 2),
            "teg_a": round(teg_a, 2),
            "teg_w": round(teg_w, 2),
            "heater_pwm": round(heater_pwm, 2),
            "fan_pwm": round(fan_pwm, 2),
            "battery_v": round(battery, 2),
            "status": status,
            "fault": fault,
        }

        r = requests.post(f"{api_URL}/api/telemetry", json=payload, timeout=10)
        print(r.status_code, payload)

if __name__ == "__main__":
    main()
