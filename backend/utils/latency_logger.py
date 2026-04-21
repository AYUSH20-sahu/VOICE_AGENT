"""Latency tracking and logging utilities."""

import time
import csv
from typing import Dict
from datetime import datetime
import os


class LatencyLogger:
    """Logger for tracking latency metrics."""

    def __init__(self, log_file: str = "latency_logs.csv"):
        """
        Initialize latency logger.
        
        Args:
            log_file: Path to CSV log file
        """
        self.log_file = log_file
        self.stages = {}
        self._ensure_file_exists()

    def _ensure_file_exists(self):
        """Create log file with headers if it doesn't exist."""
        if not os.path.exists(self.log_file):
            with open(self.log_file, 'w', newline='') as f:
                writer = csv.DictWriter(f, fieldnames=[
                    'timestamp',
                    'patient_id',
                    'total_latency_ms',
                    'stt_latency_ms',
                    'llm_latency_ms',
                    'tts_latency_ms',
                    'intent',
                    'within_target'
                ])
                writer.writeheader()

    def start_stage(self, stage_name: str):
        """
        Start timing a stage.
        
        Args:
            stage_name: Name of the stage
        """
        self.stages[stage_name] = time.time()

    def end_stage(self, stage_name: str) -> float:
        """
        End timing a stage and return duration in ms.
        
        Args:
            stage_name: Name of the stage
            
        Returns:
            Duration in milliseconds
        """
        if stage_name in self.stages:
            duration = (time.time() - self.stages[stage_name]) * 1000
            del self.stages[stage_name]
            return duration
        return 0.0

    async def log(self, patient_id: str, total_latency_ms: float, response: Dict):
        """
        Log latency metrics.
        
        Args:
            patient_id: Patient ID
            total_latency_ms: Total latency in milliseconds
            response: Response dictionary with latency details
        """
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'patient_id': patient_id,
            'total_latency_ms': total_latency_ms,
            'stt_latency_ms': response.get('stt_latency_ms', 0),
            'llm_latency_ms': response.get('llm_latency_ms', 0),
            'tts_latency_ms': response.get('tts_latency_ms', 0),
            'intent': response.get('intent', 'unknown'),
            'within_target': total_latency_ms < 450
        }

        # Write to CSV
        with open(self.log_file, 'a', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=log_entry.keys())
            writer.writerow(log_entry)

        # Print alert if latency exceeds target
        if total_latency_ms >= 450:
            print(f"⚠️  Latency alert: {total_latency_ms}ms for patient {patient_id}")

    def get_stats(self) -> Dict:
        """
        Get latency statistics.
        
        Returns:
            Dictionary with latency stats
        """
        if not os.path.exists(self.log_file):
            return {}

        latencies = []
        with open(self.log_file, 'r') as f:
            reader = csv.DictReader(f)
            for row in reader:
                latencies.append(float(row['total_latency_ms']))

        if not latencies:
            return {}

        return {
            'min': min(latencies),
            'max': max(latencies),
            'avg': sum(latencies) / len(latencies),
            'count': len(latencies),
            'within_target': sum(1 for l in latencies if l < 450)
        }
