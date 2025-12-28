using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PharmacyPOS.Infrastructure;
using PharmacyPOS.Domain;
using System.Text.Json;

namespace PharmacyPOS.API
{
    [ApiController]
    [Route("api/[controller]")]
    public class GlobalDataController : ControllerBase
    {
        private readonly AppDbContext _context;

        public GlobalDataController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("{key}")]
        public async Task<IActionResult> GetGlobalData(string key)
        {
            try
            {
                if (string.IsNullOrEmpty(key))
                {
                    return BadRequest(new { success = false, message = "Key is required" });
                }

                var data = await _context.GlobalData
                    .FirstOrDefaultAsync(gd => gd.Key == key);

                if (data == null)
                {
                    return NotFound(new { success = false, message = "Data not found for the specified key" });
                }

                return Ok(new
                {
                    success = true,
                    data = new
                    {
                        key = data.Key,
                        value = JsonSerializer.Deserialize<object>(data.Value),
                        metadata = new
                        {
                            lastModified = data.LastModified,
                            modifiedBy = data.ModifiedBy,
                            version = data.Version
                        },
                        createdAt = data.CreatedAt,
                        updatedAt = data.UpdatedAt
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Internal server error", error = ex.Message });
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetAllGlobalData([FromQuery] int? limit = null, [FromQuery] int? skip = null)
        {
            try
            {
                var actualLimit = limit ?? 100;
                var actualSkip = skip ?? 0;

                var data = await _context.GlobalData
                    .OrderByDescending(gd => gd.LastModified)
                    .Skip(actualSkip)
                    .Take(actualLimit)
                    .Select(gd => new
                    {
                        key = gd.Key,
                        value = gd.Value,
                        metadata = new
                        {
                            lastModified = gd.LastModified,
                            modifiedBy = gd.ModifiedBy,
                            version = gd.Version
                        },
                        createdAt = gd.CreatedAt,
                        updatedAt = gd.UpdatedAt
                    })
                    .ToListAsync();

                // Deserialize JSON values after the query
                var result = data.Select(item => new
                {
                    key = item.key,
                    value = JsonSerializer.Deserialize<object>(item.value),
                    metadata = item.metadata,
                    createdAt = item.createdAt,
                    updatedAt = item.updatedAt
                }).ToList();

                var total = await _context.GlobalData.CountAsync();

                return Ok(new
                {
                    success = true,
                    data = result,
                    pagination = new
                    {
                        total = total,
                        limit = actualLimit,
                        skip = actualSkip,
                        hasMore = (actualSkip + actualLimit) < total
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Internal server error", error = ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> SetGlobalData([FromBody] SetGlobalDataRequest request)
        {
            try
            {
                if (string.IsNullOrEmpty(request.Key))
                {
                    return BadRequest(new { success = false, message = "Key is required" });
                }

                if (request.Value == null)
                {
                    return BadRequest(new { success = false, message = "Value is required" });
                }

                var existingData = await _context.GlobalData
                    .FirstOrDefaultAsync(gd => gd.Key == request.Key);

                var now = DateTime.UtcNow;
                var valueJson = JsonSerializer.Serialize(request.Value);

                if (existingData != null)
                {
                    // Update existing data
                    existingData.Value = valueJson;
                    existingData.LastModified = now;
                    existingData.ModifiedBy = request.ModifiedBy ?? "system";
                    existingData.Version += 1;
                    existingData.UpdatedAt = now;
                }
                else
                {
                    // Create new data
                    var newData = new GlobalData
                    {
                        Key = request.Key,
                        Value = valueJson,
                        LastModified = now,
                        ModifiedBy = request.ModifiedBy ?? "system",
                        Version = 1,
                        CreatedAt = now,
                        UpdatedAt = now
                    };
                    _context.GlobalData.Add(newData);
                }

                await _context.SaveChangesAsync();

                var result = await _context.GlobalData
                    .FirstOrDefaultAsync(gd => gd.Key == request.Key);

                return Ok(new
                {
                    success = true,
                    message = existingData != null ? "Data updated successfully" : "Data created successfully",
                    data = new
                    {
                        key = result.Key,
                        value = JsonSerializer.Deserialize<object>(result.Value),
                        metadata = new
                        {
                            lastModified = result.LastModified,
                            modifiedBy = result.ModifiedBy,
                            version = result.Version
                        },
                        createdAt = result.CreatedAt,
                        updatedAt = result.UpdatedAt
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Internal server error", error = ex.Message });
            }
        }

        [HttpPut("{key}")]
        public async Task<IActionResult> UpdateGlobalData(string key, [FromBody] UpdateGlobalDataRequest request)
        {
            try
            {
                if (string.IsNullOrEmpty(key))
                {
                    return BadRequest(new { success = false, message = "Key is required" });
                }

                if (request.Value == null)
                {
                    return BadRequest(new { success = false, message = "Value is required" });
                }

                var existingData = await _context.GlobalData
                    .FirstOrDefaultAsync(gd => gd.Key == key);

                var now = DateTime.UtcNow;
                var valueJson = JsonSerializer.Serialize(request.Value);

                if (existingData != null)
                {
                    // Update existing data
                    existingData.Value = valueJson;
                    existingData.LastModified = now;
                    existingData.ModifiedBy = request.ModifiedBy ?? "system";
                    existingData.Version += 1;
                    existingData.UpdatedAt = now;
                }
                else
                {
                    // Create new data
                    var newData = new GlobalData
                    {
                        Key = key,
                        Value = valueJson,
                        LastModified = now,
                        ModifiedBy = request.ModifiedBy ?? "system",
                        Version = 1,
                        CreatedAt = now,
                        UpdatedAt = now
                    };
                    _context.GlobalData.Add(newData);
                }

                await _context.SaveChangesAsync();

                var result = await _context.GlobalData
                    .FirstOrDefaultAsync(gd => gd.Key == key);

                return Ok(new
                {
                    success = true,
                    message = "Data updated successfully",
                    data = new
                    {
                        key = result.Key,
                        value = JsonSerializer.Deserialize<object>(result.Value),
                        metadata = new
                        {
                            lastModified = result.LastModified,
                            modifiedBy = result.ModifiedBy,
                            version = result.Version
                        },
                        createdAt = result.CreatedAt,
                        updatedAt = result.UpdatedAt
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Internal server error", error = ex.Message });
            }
        }

        [HttpDelete("{key}")]
        public async Task<IActionResult> DeleteGlobalData(string key)
        {
            try
            {
                if (string.IsNullOrEmpty(key))
                {
                    return BadRequest(new { success = false, message = "Key is required" });
                }

                var data = await _context.GlobalData
                    .FirstOrDefaultAsync(gd => gd.Key == key);

                if (data == null)
                {
                    return NotFound(new { success = false, message = "Data not found for the specified key" });
                }

                _context.GlobalData.Remove(data);
                await _context.SaveChangesAsync();

                return Ok(new
                {
                    success = true,
                    message = "Data deleted successfully",
                    data = new
                    {
                        key = data.Key,
                        deletedAt = DateTime.UtcNow
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = "Internal server error", error = ex.Message });
            }
        }

        [HttpGet("health")]
        public async Task<IActionResult> GetHealth()
        {
            try
            {
                var canConnect = await _context.Database.CanConnectAsync();
                var dataCount = await _context.GlobalData.CountAsync();

                return Ok(new
                {
                    status = "healthy",
                    timestamp = DateTime.UtcNow,
                    uptime = Environment.TickCount64 / 1000,
                    storage = "sql-server",
                    dataCount = dataCount,
                    database = _context.Database.GetDbConnection().Database,
                    connected = canConnect
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    status = "unhealthy",
                    error = ex.Message,
                    timestamp = DateTime.UtcNow
                });
            }
        }
    }

    public class SetGlobalDataRequest
    {
        public string Key { get; set; } = string.Empty;
        public object Value { get; set; } = new();
        public string? ModifiedBy { get; set; }
    }

    public class UpdateGlobalDataRequest
    {
        public object Value { get; set; } = new();
        public string? ModifiedBy { get; set; }
    }
}
