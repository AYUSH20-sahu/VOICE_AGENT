/**
 * Appointments REST API Router - TypeScript
 * Handles CRUD operations for appointments
 */

import express, { Router, Request, Response } from 'express';
import { redis } from '../main.js';
import { v4 as uuidv4 } from 'uuid';

interface Appointment {
  id: string;
  patientId: string;
  date: string;
  time: string;
  reason: string;
  doctor: string;
  status: 'scheduled' | 'rescheduled' | 'cancelled' | 'completed';
  reminderSent: boolean;
  createdAt: string;
}

interface Patient {
  id: string;
  name?: string;
  language?: string;
  preferredHospital?: string;
}

const router: Router = express.Router();

// Store appointments in Redis (in production, use PostgreSQL)
// Key format: appointment:{appointmentId}
// Key format: patient:{patientId}:appointments -> list of appointment IDs

/**
 * Create a new appointment
 * POST /api/appointments/create
 */
router.post('/create', async (req: Request, res: Response) => {
  try {
    const { patientId, date, time, reason, doctor } = req.body;

    // VALIDATION RULE #1: Check required fields
    if (!patientId || !date || !time || !reason) {
      return res.status(400).json({
        error: 'Missing required fields: patientId, date, time, reason',
        details: {
          patientId: patientId ? 'provided' : 'MISSING',
          date: date ? 'provided' : 'MISSING',
          time: time ? 'provided' : 'MISSING',
          reason: reason ? 'provided' : 'MISSING',
        },
      });
    }

    // VALIDATION RULE #2: Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD',
        example: '2026-05-15',
      });
    }

    // VALIDATION RULE #3: Validate time format (HH:MM)
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      return res.status(400).json({
        error: 'Invalid time format. Use HH:MM (24-hour format)',
        example: '14:30',
      });
    }

    // VALIDATION RULE #4: Check if appointment is in the past
    const appointmentDate = new Date(`${date}T${time}`);
    if (appointmentDate < new Date()) {
      return res.status(400).json({
        error: 'Cannot book appointment in the past',
        currentTime: new Date().toISOString(),
        requestedTime: appointmentDate.toISOString(),
      });
    }

    // VALIDATION RULE #5: Validate doctor ID if provided
    const validDoctors = ['Dr. Smith', 'Dr. Johnson', 'Dr. Williams', 'General'];
    if (doctor && !validDoctors.includes(doctor)) {
      return res.status(400).json({
        error: 'Invalid doctor ID',
        validDoctors: validDoctors,
        provided: doctor,
      });
    }

    // Check for conflicts
    const appointmentIds = await redis.lRange(
      `patient:${patientId}:appointments`,
      0,
      -1
    );

    for (const id of appointmentIds) {
      const existingAppointment = await redis.get(`appointment:${id}`);
      if (existingAppointment) {
        const appt = JSON.parse(existingAppointment);
        if (appt.date === date && appt.time === time && appt.status !== 'cancelled') {
          return res.status(409).json({
            error: 'Slot already booked at this time',
            suggestion: ['10:30 AM', '2:00 PM', '4:30 PM'],
          });
        }
      }
    }

    const appointmentId = uuidv4();
    const appointment: Appointment = {
      id: appointmentId,
      patientId,
      date,
      time,
      reason,
      doctor: doctor || 'General',
      status: 'scheduled',
      reminderSent: false,
      createdAt: new Date().toISOString(),
    };

    // Store appointment
    await redis.setEx(
      `appointment:${appointmentId}`,
      86400 * 365, // 1 year TTL
      JSON.stringify(appointment)
    );

    // Add to patient's appointments list
    await redis.rPush(`patient:${patientId}:appointments`, appointmentId);

    console.log(`[Appointment] Created: ${appointmentId} for patient ${patientId}`);

    res.status(201).json({
      status: 'success',
      message: 'Appointment created successfully',
      appointment,
    });
  } catch (error) {
    console.error('[Appointment Error]', error);
    res.status(500).json({
      error: 'Failed to create appointment',
    });
  }
});

/**
 * Get all appointments for a patient
 * GET /api/appointments/list/{patientId}
 */
router.get('/list/:patientId', async (req: Request, res: Response) => {
  try {
    const { patientId } = req.params;

    const appointmentIds = await redis.lRange(
      `patient:${patientId}:appointments`,
      0,
      -1
    );

    const appointments: Appointment[] = [];

    for (const id of appointmentIds) {
      const data = await redis.get(`appointment:${id}`);
      if (data) {
        appointments.push(JSON.parse(data));
      }
    }

    res.json({
      status: 'success',
      patientId,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error('[Appointment Error]', error);
    res.status(500).json({
      error: 'Failed to retrieve appointments',
    });
  }
});

/**
 * Reschedule an appointment
 * PUT /api/appointments/{appointmentId}
 */
router.put('/:appointmentId', async (req: Request, res: Response) => {
  try {
    const { appointmentId } = req.params;
    const { date, time } = req.body;

    // VALIDATION: Check required fields
    if (!date || !time) {
      return res.status(400).json({
        error: 'Missing required fields: date, time',
      });
    }

    // VALIDATION: Date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD',
      });
    }

    // VALIDATION: Time format (HH:MM)
    const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      return res.status(400).json({
        error: 'Invalid time format. Use HH:MM (24-hour format)',
      });
    }

    const appointmentData = await redis.get(`appointment:${appointmentId}`);

    if (!appointmentData) {
      return res.status(404).json({
        error: 'Appointment not found',
      });
    }

    const appointment: Appointment = JSON.parse(appointmentData);

    // VALIDATION: New date is not in past
    const newDate = new Date(`${date}T${time}`);
    if (newDate < new Date()) {
      return res.status(400).json({
        error: 'Cannot reschedule to a past date/time',
        currentTime: new Date().toISOString(),
        requestedTime: newDate.toISOString(),
      });
    }

    // VALIDATION RULE #6: Check for conflicts with reschedule
    const appointmentIds = await redis.lRange(
      `patient:${appointment.patientId}:appointments`,
      0,
      -1
    );

    for (const id of appointmentIds) {
      if (id === appointmentId) continue; // Skip current appointment
      const existingAppointment = await redis.get(`appointment:${id}`);
      if (existingAppointment) {
        const appt = JSON.parse(existingAppointment);
        if (appt.date === date && appt.time === time && appt.status !== 'cancelled') {
          return res.status(409).json({
            error: 'New slot is already booked',
            suggestion: ['10:30 AM', '2:00 PM', '4:30 PM'],
          });
        }
      }
    }

    // Update appointment
    appointment.date = date;
    appointment.time = time;
    appointment.status = 'rescheduled';

    await redis.set(`appointment:${appointmentId}`, JSON.stringify(appointment));

    console.log(
      `[Appointment] Rescheduled: ${appointmentId} to ${date} at ${time}`
    );

    res.json({
      status: 'success',
      message: 'Appointment rescheduled successfully',
      appointment,
    });
  } catch (error) {
    console.error('[Appointment Error]', error);
    res.status(500).json({
      error: 'Failed to reschedule appointment',
    });
  }
});

/**
 * Cancel an appointment
 * DELETE /api/appointments/{appointmentId}
 */
router.delete('/:appointmentId', async (req: Request, res: Response) => {
  try {
    const { appointmentId } = req.params;

    const appointmentData = await redis.get(`appointment:${appointmentId}`);

    if (!appointmentData) {
      return res.status(404).json({
        error: 'Appointment not found',
      });
    }

    const appointment: Appointment = JSON.parse(appointmentData);

    // Mark as cancelled instead of deleting
    appointment.status = 'cancelled';

    await redis.set(`appointment:${appointmentId}`, JSON.stringify(appointment));

    console.log(`[Appointment] Cancelled: ${appointmentId}`);

    res.json({
      status: 'success',
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (error) {
    console.error('[Appointment Error]', error);
    res.status(500).json({
      error: 'Failed to cancel appointment',
    });
  }
});

/**
 * Check doctor availability
 * GET /api/appointments/availability?date=YYYY-MM-DD&doctor=name
 */
router.get('/availability', async (req: Request, res: Response) => {
  try {
    const { date, doctor } = req.query;

    if (!date) {
      return res.status(400).json({
        error: 'Missing required parameter: date',
      });
    }

    // Get all appointments for the date
    const keys = await redis.keys('appointment:*');
    const bookedSlots: string[] = [];

    for (const key of keys) {
      const data = await redis.get(key);
      if (data) {
        const appt = JSON.parse(data);
        if (appt.date === date && appt.status !== 'cancelled') {
          if (!doctor || appt.doctor === doctor) {
            bookedSlots.push(appt.time);
          }
        }
      }
    }

    // Available time slots
    const allSlots = [
      '09:00',
      '09:30',
      '10:00',
      '10:30',
      '11:00',
      '11:30',
      '14:00',
      '14:30',
      '15:00',
      '15:30',
      '16:00',
      '16:30',
    ];

    const availableSlots = allSlots.filter((slot) => !bookedSlots.includes(slot));

    res.json({
      status: 'success',
      date,
      doctor: doctor || 'Any',
      bookedSlots,
      availableSlots,
      totalSlots: allSlots.length,
      availableCount: availableSlots.length,
    });
  } catch (error) {
    console.error('[Appointment Error]', error);
    res.status(500).json({
      error: 'Failed to check availability',
    });
  }
});

/**
 * Send appointment reminder
 * POST /api/appointments/{appointmentId}/remind
 */
router.post('/:appointmentId/remind', async (req: Request, res: Response) => {
  try {
    const { appointmentId } = req.params;

    const appointmentData = await redis.get(`appointment:${appointmentId}`);

    if (!appointmentData) {
      return res.status(404).json({
        error: 'Appointment not found',
      });
    }

    const appointment: Appointment = JSON.parse(appointmentData);
    appointment.reminderSent = true;

    await redis.set(`appointment:${appointmentId}`, JSON.stringify(appointment));

    console.log(`[Reminder] Sent for appointment: ${appointmentId}`);

    res.json({
      status: 'success',
      message: 'Reminder sent successfully',
    });
  } catch (error) {
    console.error('[Appointment Error]', error);
    res.status(500).json({
      error: 'Failed to send reminder',
    });
  }
});

export default router;
