'use client';

import { useState } from 'react';
import {
  UsersIcon,
  TruckIcon,
  CalendarIcon,
  CurrencyDollarIcon,
} from "@heroicons/react/24/outline";

const stats = [
  { name: 'Total Users', value: '2,543', icon: UsersIcon, change: '+12%', changeType: 'increase' },
  { name: 'Active Vehicles', value: '1,234', icon: TruckIcon, change: '+8%', changeType: 'increase' },
  { name: 'Active Bookings', value: '456', icon: CalendarIcon, change: '+23%', changeType: 'increase' },
  { name: 'Total Revenue', value: '₺45,678', icon: CurrencyDollarIcon, change: '+15%', changeType: 'increase' },
];

const recentActivities = [
  {
    id: 1,
    type: 'user',
    action: 'New user registration',
    user: 'John Doe',
    time: '5 minutes ago',
  },
  {
    id: 2,
    type: 'vehicle',
    action: 'New vehicle added',
    user: 'Jane Smith',
    time: '1 hour ago',
  },
  {
    id: 3,
    type: 'booking',
    action: 'New booking created',
    user: 'Mike Johnson',
    time: '2 hours ago',
  },
  {
    id: 4,
    type: 'verification',
    action: 'Identity verification approved',
    user: 'Sarah Wilson',
    time: '3 hours ago',
  },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <div className="flex space-x-3">
          <button className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
            Generate Report
          </button>
          <button className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
            Export Data
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.name}
            className="relative overflow-hidden bg-white rounded-lg shadow"
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <stat.icon className="w-6 h-6 text-gray-400" aria-hidden="true" />
                </div>
                <div className="flex-1 w-0 ml-5">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {stat.name}
                    </dt>
                    <dd>
                      <div className="text-lg font-medium text-gray-900">
                        {stat.value}
                      </div>
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span
                  className={`font-medium ${
                    stat.changeType === 'increase'
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {stat.change}
                </span>
                <span className="text-gray-500"> from last month</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:px-6">
          <h3 className="text-lg font-medium leading-6 text-gray-900">
            Recent Activity
          </h3>
        </div>
        <div className="border-t border-gray-200">
          <ul role="list" className="divide-y divide-gray-200">
            {recentActivities.map((activity) => (
              <li key={activity.id} className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      {activity.type === 'user' && (
                        <UsersIcon className="w-5 h-5 text-gray-400" />
                      )}
                      {activity.type === 'vehicle' && (
                        <TruckIcon className="w-5 h-5 text-gray-400" />
                      )}
                      {activity.type === 'booking' && (
                        <CalendarIcon className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.action}
                      </p>
                      <p className="text-sm text-gray-500">{activity.user}</p>
                    </div>
                  </div>
                  <div className="ml-2 flex-shrink-0">
                    <p className="text-sm text-gray-500">{activity.time}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}