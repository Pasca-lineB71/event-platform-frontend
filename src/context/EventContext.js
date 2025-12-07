// src/context/EventContext.js
import React, { createContext, useState, useEffect } from 'react';
import { eventAPI } from '../api/axiosConfig';

export const EventContext = createContext();

export const EventProvider = ({ children }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    try {
      const data = await eventAPI.getAll();
      setEvents(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  return (
    <EventContext.Provider value={{ events, loading, fetchEvents }}>
      {children}
    </EventContext.Provider>
  );
};
