import { useState } from 'react';
import {
  Thermometer,
  Droplets,
  CloudRain,
  Activity,
  Heart,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Car,
  Users,
  Camera,
  MapPin,
  Play,
  Circle,
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import {
  mockAnimals,
  mockAlerts,
  mockVisitors,
  mockTasks,
  mockWeatherData,
} from '../data/mockData';

const Dashboard = () => {
  const { farmer } = useAuth();
  const [selectedAnimal, setSelectedAnimal] = useState(mockAnimals[0]);
  const [showVisitorForm, setShowVisitorForm] = useState(false);
  const [tasks, setTasks] = useState(mockTasks);

  const currentWeather = mockWeatherData[mockWeatherData.length - 1];
  const healthyAnimals = mockAnimals.filter((a) => a.healthStatus === 'healthy').length;
  const totalAnimals = mockAnimals.length;

  // Prepare chart data from mockWeatherData
  const weatherData = mockWeatherData.slice(-7).map((data) => {
    const date = new Date(data.date);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return {
      day: dayNames[date.getDay()],
      temp: data.temperature,
    };
  });

  const humidityData = mockWeatherData.slice(-7).map((data) => {
    const date = new Date(data.date);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return {
      day: dayNames[date.getDay()],
      humidity: data.humidity,
    };
  });

  const toggleTask = (taskId: string) => {
    setTasks(tasks.map(task => 
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getVitalColor = (value: number, normal: [number, number]) => {
    if (value < normal[0] || value > normal[1]) return 'text-red-600';
    return 'text-green-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-600 mt-1">Welcome back, {farmer?.name}</p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-slate-600">
          <MapPin className="w-4 h-4" />
          <span>{farmer?.pincode}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Total Animals</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">{totalAnimals}</p>
            </div>
            <Activity className="w-12 h-12 text-green-600 opacity-20" />
          </div>
          <div className="mt-4 flex items-center text-sm text-green-600">
            <TrendingUp className="w-4 h-4 mr-1" />
            <span>
              {healthyAnimals}/{totalAnimals} Healthy
            </span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Temperature</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">
                {currentWeather.temperature}°C
              </p>
            </div>
            <Thermometer className="w-12 h-12 text-orange-600 opacity-20" />
          </div>
          <div className="mt-4 flex items-center text-sm text-slate-600">
            <Droplets className="w-4 h-4 mr-1" />
            <span>Humidity: {currentWeather.humidity}%</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">Rainfall Today</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">
                {currentWeather.rainfall}mm
              </p>
            </div>
            <CloudRain className="w-12 h-12 text-blue-600 opacity-20" />
          </div>
          <div className="mt-4 flex items-center text-sm text-slate-600">
            <Activity className="w-4 h-4 mr-1" />
            <span>Last 7 days trend</span>
          </div>
        </div>
      </div>

      {/* Weather & Humidity Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Weather Chart */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Temperature Trends</h2>
          <div className="grid grid-cols-1 gap-4 mb-6">
            <div className="bg-orange-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-600 text-sm">Current Temperature</p>
                  <p className="text-2xl font-bold text-orange-900">{currentWeather.temperature}°C</p>
                  <p className="text-xs text-orange-700">Last 7 days trend</p>
                </div>
                <Thermometer className="h-8 w-8 text-orange-500" />
              </div>
            </div>
          </div>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weatherData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="temp" stroke="#f97316" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Humidity Chart */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Humidity Trends</h2>
          <div className="grid grid-cols-1 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Current Humidity</p>
                  <p className="text-2xl font-bold text-blue-900">{currentWeather.humidity}%</p>
                  <p className="text-xs text-blue-700">Optimal for livestock</p>
                </div>
                <Droplets className="h-8 w-8 text-blue-500" />
              </div>
            </div>
          </div>
          
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={humidityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="humidity" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow-md border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">IoT Sensor Analytics</h2>
              <p className="text-sm text-slate-600 mt-1">Real-time animal health monitoring</p>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-4 mb-6">
                {mockAnimals.map((animal) => (
                  <button
                    key={animal.id}
                    onClick={() => setSelectedAnimal(animal)}
                    className={`p-4 border-2 rounded-lg text-left transition-all ${
                      selectedAnimal.id === animal.id
                        ? 'border-green-500 bg-green-50'
                        : `border-slate-200 hover:border-green-300 ${getStatusColor(
                            animal.healthStatus
                          )}`
                    }`}
                  >
                    <p className="font-semibold text-slate-800">{animal.earTagCode}</p>
                    <p className="text-xs text-slate-600 mt-1 capitalize">
                      {animal.breed}
                    </p>
                  </button>
                ))}
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-800">
                    {selectedAnimal.earTagCode} - Vitals
                  </h3>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(
                      selectedAnimal.healthStatus
                    )}`}
                  >
                    {selectedAnimal.healthStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Body Temperature</span>
                      <Thermometer className="w-4 h-4 text-slate-400" />
                    </div>
                    <p
                      className={`text-2xl font-bold ${getVitalColor(
                        selectedAnimal.vitals.bodyTemperature,
                        [40.5, 41.5]
                      )}`}
                    >
                      {selectedAnimal.vitals.bodyTemperature}°C
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Normal: 40.5-41.5°C</p>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Heart Rate</span>
                      <Heart className="w-4 h-4 text-slate-400" />
                    </div>
                    <p
                      className={`text-2xl font-bold ${getVitalColor(
                        selectedAnimal.vitals.heartRate,
                        [250, 300]
                      )}`}
                    >
                      {selectedAnimal.vitals.heartRate} BPM
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Normal: 250-300 BPM</p>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Activity Level</span>
                      <Activity className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-2xl font-bold text-slate-800 capitalize">
                      {selectedAnimal.vitals.activityLevel}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Steps: {selectedAnimal.vitals.stepsTaken}
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Resting Duration</span>
                      <Clock className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-2xl font-bold text-slate-800">
                      {selectedAnimal.vitals.restingDuration}h
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Last 24 hours</p>
                  </div>
                </div>

                {selectedAnimal.healthStatus !== 'healthy' && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-start space-x-3">
                      <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-red-800">Health Alert</p>
                        <p className="text-sm text-red-700 mt-1">
                          {selectedAnimal.healthStatus === 'critical'
                            ? 'Critical condition detected. Immediate attention required. Low temperature and minimal activity suggest possible illness.'
                            : 'Below normal activity levels. Recommend checking feed area and monitoring closely.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Live CCTV Feed</h2>
                  <p className="text-sm text-slate-600 mt-1">Real-time farm monitoring</p>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-red-600 font-medium">LIVE</span>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="relative bg-black rounded-lg overflow-hidden mb-4">
                <video 
                  className="w-full h-64 object-cover"
                  autoPlay 
                  muted 
                  loop
                  src="/cctvvideo.mov"
                >
                  Your browser does not support the video tag.
                </video>
                <div className="absolute top-4 left-4 bg-black bg-opacity-60 text-white px-3 py-1 rounded text-sm">
                  Camera 1 - Main Feeding Area
                </div>
                <div className="absolute top-4 right-4 bg-black bg-opacity-60 text-white px-3 py-1 rounded text-sm">
                  {new Date().toLocaleTimeString()}
                </div>
              </div>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-start space-x-3">
                  <Activity className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-green-800">Live Analysis</p>
                    <p className="text-sm text-green-700 mt-1">
                      ✓ Healthy livestock currently feeding normally<br/>
                      ✓ 8 animals detected in feeding area<br/>
                      ✓ Feed levels adequate
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Users className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-blue-800">Visitor Detected</p>
                    <p className="text-sm text-blue-700 mt-1">
                      1 authorized person detected near fence perimeter
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">Activity Logs</h2>
              <p className="text-sm text-slate-600 mt-1">Movement and visitor tracking</p>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {mockVisitors.slice(0, 3).map((visitor) => (
                  <div
                    key={visitor.id}
                    className="flex items-start space-x-4 p-4 bg-slate-50 rounded-lg"
                  >
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      {visitor.vehicleNumber ? (
                        <Car className="w-5 h-5 text-blue-600" />
                      ) : (
                        <Users className="w-5 h-5 text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-slate-800">{visitor.name}</p>
                        <span className="text-xs text-slate-500">
                          {new Date(visitor.entryTime).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">{visitor.purpose}</p>
                      {visitor.vehicleNumber && (
                        <p className="text-xs text-slate-500 mt-1">
                          Vehicle: {visitor.vehicleNumber}
                        </p>
                      )}
                      {visitor.qrScanned && (
                        <span className="inline-block mt-2 px-2 py-1 bg-green-100 text-green-700 text-xs rounded">
                          QR Verified
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {showVisitorForm && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h3 className="font-semibold text-blue-800 mb-3">Log New Visitor</h3>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Visitor Name"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Purpose of Visit"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Vehicle Number (Optional)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                    <div className="flex space-x-2">
                      <button className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                        Save Entry
                      </button>
                      <button
                        onClick={() => setShowVisitorForm(false)}
                        className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {!showVisitorForm && (
                <button
                  onClick={() => setShowVisitorForm(true)}
                  className="w-full mt-4 px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg text-slate-600 hover:border-green-500 hover:text-green-600 transition-colors"
                >
                  + Add Visitor Entry
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-md border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">Critical Alerts</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {mockAlerts.slice(0, 4).map((alert) => (
                <div key={alert.id} className="p-4 hover:bg-slate-50">
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                        alert.severity === 'critical'
                          ? 'bg-red-500'
                          : alert.severity === 'warning'
                          ? 'bg-yellow-500'
                          : 'bg-blue-500'
                      }`}
                    ></div>
                    <div className="flex-1">
                      <p className="text-sm text-slate-700">{alert.message}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md border border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800">Today's Tasks</h2>
                <span className="text-sm text-slate-500">
                  {tasks.filter(t => t.completed).length}/{tasks.length} completed
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-1">Daily farm management checklist</p>
            </div>
            <div className="p-6 space-y-4">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className={`flex items-start space-x-4 p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
                    task.completed 
                      ? 'bg-green-50 border-green-200 hover:bg-green-100' 
                      : 'bg-white border-slate-200 hover:border-green-300 hover:bg-green-50'
                  }`}
                >
                  <div className="flex-shrink-0 mt-1">
                    {task.completed ? (
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-400 hover:text-green-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p
                      className={`text-base font-medium ${
                        task.completed 
                          ? 'text-green-800 line-through' 
                          : 'text-slate-800'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className={`text-sm mt-1 ${
                      task.completed ? 'text-green-600' : 'text-slate-600'
                    }`}>
                      {task.description}
                    </p>
                    {task.completed && (
                      <span className="inline-block mt-2 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                        ✓ Completed
                      </span>
                    )}
                  </div>
                </div>
              ))}
              
              <div className="mt-6 p-4 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300">
                <div className="text-center">
                  <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-600 font-medium">Great progress!</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Click on tasks above to mark them as complete
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg shadow-md border border-green-200 p-6">
            <div className="flex items-start space-x-3">
              <Activity className="w-6 h-6 text-green-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-green-800">Smart Suggestion</h3>
                <p className="text-sm text-green-700 mt-2">
                  Two birds show reduced motion. Recommend checking feed area for crowding and
                  ensuring adequate water supply.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
