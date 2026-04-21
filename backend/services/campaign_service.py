"""Campaign service for outbound appointment reminders."""

import asyncio
from datetime import datetime, timedelta
from typing import List, Dict
from sqlalchemy.orm import AsyncSession
from sqlalchemy import select
from backend.models import Appointment, AppointmentStatus
from backend.services.tts import TTSService


class CampaignService:
    """Service for managing outbound appointment reminders."""

    def __init__(self, tts_service: TTSService, websocket_manager):
        """
        Initialize campaign service.
        
        Args:
            tts_service: Text-to-speech service instance
            websocket_manager: WebSocket connection manager
        """
        self.tts_service = tts_service
        self.websocket_manager = websocket_manager

    async def send_reminders(self, db: AsyncSession):
        """
        Send appointment reminders for tomorrow.
        
        Args:
            db: Database session
        """
        tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')

        # Query appointments for tomorrow
        stmt = select(Appointment).where(
            (Appointment.date == tomorrow) &
            (Appointment.status == AppointmentStatus.CONFIRMED) &
            (Appointment.reminder_sent == False)
        )
        result = await db.execute(stmt)
        appointments = result.scalars().all()

        for appointment in appointments:
            await self.initiate_outbound_call(
                db,
                appointment.patient_id,
                f"Reminder: You have an appointment tomorrow at {appointment.time}"
            )

    async def initiate_outbound_call(self, db: AsyncSession, patient_id: str, message: str):
        """
        Initiate an outbound call to a patient.
        
        Args:
            db: Database session
            patient_id: Patient ID
            message: Message to deliver
        """
        try:
            print(f"Initiating call to {patient_id}: {message}")

            # Generate speech
            audio = await self.tts_service.text_to_speech(message, 'en')

            # Send via WebSocket if patient is connected
            if patient_id in self.websocket_manager.active_connections:
                await self.websocket_manager.send_message(patient_id, {
                    'type': 'outbound',
                    'audio': audio.hex(),  # Convert bytes to hex for JSON serialization
                    'text': message
                })

            # Mark reminder as sent in database
            stmt = select(Appointment).where(
                Appointment.patient_id == patient_id
            )
            result = await db.execute(stmt)
            appointment = result.scalars().first()
            if appointment:
                appointment.reminder_sent = True
                await db.commit()

        except Exception as e:
            print(f"Error sending reminder to {patient_id}: {str(e)}")

    async def schedule_reminders(self, db: AsyncSession, interval_hours: int = 24):
        """
        Schedule reminders to run periodically.
        
        Args:
            db: Database session
            interval_hours: Interval between reminder sends in hours
        """
        while True:
            try:
                await self.send_reminders(db)
                await asyncio.sleep(interval_hours * 3600)
            except Exception as e:
                print(f"Error in reminder scheduling: {str(e)}")
                await asyncio.sleep(60)
